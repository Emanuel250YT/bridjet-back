import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';
import { RegistrationsRepository } from '../repositories/registrations.repository';
import { UsersRepository } from '../repositories/users.repository';
import { WalletsRepository } from '../repositories/wallets.repository';
import { MailerService } from '../services/mailer.service';
import { CryptoService } from '../services/crypto.service';
import { AuthProvider } from '../entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private registrationsRepo: RegistrationsRepository,
    private usersRepo: UsersRepository,
    private walletsRepo: WalletsRepository,
    private mailerService: MailerService,
    private cryptoService: CryptoService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async createRegistration(email: string) {
    // Check if user already exists
    const existingUser = await this.usersRepo.findByEmail(email);
    if (existingUser && existingUser.isActive) {
      throw new HttpException('Email already registered', HttpStatus.CONFLICT);
    }

    // 1. Generate private key (32 bytes)
    const privateKey = this.cryptoService.generatePrivateKey();

    // 2. Generate random passphrase
    const passphrase = this.cryptoService.generatePassphrase();

    // 3. Encrypt private key with passphrase
    const encryptedKey = this.cryptoService.encryptWithPassphrase(
      Buffer.from(privateKey, 'hex'),
      passphrase,
    );

    // 4. Encrypt passphrase with SERVER_AES_KEY
    const encryptedPassphrase = this.cryptoService.encryptPassphrase(passphrase);

    // 5. Create token
    const tokenId = uuidv4();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // 6. Save registration
    await this.registrationsRepo.create({
      tokenId,
      email,
      ciphertext: encryptedKey.ciphertext,
      iv: encryptedKey.iv,
      tag: encryptedKey.tag,
      passEnc: encryptedPassphrase.ciphertext,
      iv2: encryptedPassphrase.iv,
      tag2: encryptedPassphrase.tag,
      expiresAt,
      used: false,
    });

    // 7. Send magic link
    const passPayload = this.cryptoService.createPassphrasePayload(encryptedPassphrase);
    const frontendUrl = this.config.get<string>('FRONTEND_URL');
    const link = `${frontendUrl}/activate?token=${tokenId}&p=${encodeURIComponent(passPayload)}`;

    await this.mailerService.sendMagicLink(email, link);
  }

  async activate(tokenId: string, passPayload: string) {
    // Find registration
    const registration = await this.registrationsRepo.findByToken(tokenId);
    
    if (!registration || registration.used) {
      return null;
    }

    if (registration.expiresAt < new Date()) {
      return null;
    }

    try {
      // Parse and decrypt passphrase
      const encryptedPassphrase = this.cryptoService.parsePassphrasePayload(passPayload);
      const passphrase = this.cryptoService.decryptPassphrase(encryptedPassphrase);

      // Decrypt private key
      const encryptedKey = {
        ciphertext: registration.ciphertext,
        iv: registration.iv,
        tag: registration.tag,
      };
      const privateKeyBuffer = this.cryptoService.decryptWithPassphrase(encryptedKey, passphrase);
      const privateKey = `0x${privateKeyBuffer.toString('hex')}`;

      // Create user (if not exists) and wallet
      let user = await this.usersRepo.findByEmail(registration.email);
      
      if (!user) {
        user = await this.usersRepo.create({
          email: registration.email,
          provider: AuthProvider.EMAIL,
          isActive: false, // Will be active after setting password
        });
      }

      // Save wallet
      const encryptedPass = {
        ciphertext: registration.passEnc,
        iv: registration.iv2,
        tag: registration.tag2,
      };

      await this.walletsRepo.create({
        userId: user.id,
        ciphertext: registration.ciphertext,
        iv: registration.iv,
        tag: registration.tag,
        passEnc: encryptedPass.ciphertext,
        iv2: encryptedPass.iv,
        tag2: encryptedPass.tag,
      });

      // Mark registration as used
      await this.registrationsRepo.markUsed(tokenId);

      return {
        privateKey,
        email: registration.email,
        userId: user.id,
      };
    } catch (error) {
      console.error('Activation error:', error);
      return null;
    }
  }

  async setPassword(email: string, password: string, privateKey: string) {
    const user = await this.usersRepo.findByEmail(email);
    
    if (!user) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Activate user and set password
    await this.usersRepo.update(user.id, {
      password: hashedPassword,
      isActive: true,
    });

    // Generate JWT token
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return { accessToken };
  }

  async login(email: string, password: string) {
    const user = await this.usersRepo.findByEmail(email);
    
    if (!user || !user.password) {
      return null;
    }

    if (!user.isActive) {
      throw new HttpException('Account not activated', HttpStatus.FORBIDDEN);
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return null;
    }

    // Get wallet to decrypt private key
    const wallet = await this.walletsRepo.findByUserId(user.id);
    if (!wallet) {
      throw new HttpException('Wallet not found', HttpStatus.NOT_FOUND);
    }

    // Decrypt private key
    const encryptedPassphrase = {
      ciphertext: wallet.passEnc,
      iv: wallet.iv2,
      tag: wallet.tag2,
    };
    const passphrase = this.cryptoService.decryptPassphrase(encryptedPassphrase);

    const encryptedKey = {
      ciphertext: wallet.ciphertext,
      iv: wallet.iv,
      tag: wallet.tag,
    };
    const privateKeyBuffer = this.cryptoService.decryptWithPassphrase(encryptedKey, passphrase);
    const privateKey = `0x${privateKeyBuffer.toString('hex')}`;

    // Generate JWT
    const accessToken = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return {
      accessToken,
      privateKey,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
      },
    };
  }
}
