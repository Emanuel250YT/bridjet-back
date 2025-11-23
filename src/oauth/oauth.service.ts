import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersRepository } from '../repositories/users.repository';
import { WalletsRepository } from '../repositories/wallets.repository';
import { CryptoService } from '../services/crypto.service';
import { AuthProvider } from '../entities/user.entity';

@Injectable()
export class OAuthService {
  constructor(
    private usersRepo: UsersRepository,
    private walletsRepo: WalletsRepository,
    private cryptoService: CryptoService,
    private jwtService: JwtService,
  ) {}

  async handleOAuthLogin(
    provider: AuthProvider,
    providerId: string,
    email: string,
    name?: string,
    avatar?: string,
  ) {
    // Find or create user
    let user = await this.usersRepo.findByProvider(provider, providerId);

    if (!user) {
      // Check if email already exists with different provider
      const existingUser = await this.usersRepo.findByEmail(email);
      
      if (existingUser) {
        // Link OAuth provider to existing user
        user = existingUser;
        await this.usersRepo.update(user.id, {
          provider,
          providerId,
          name: name || user.name,
          avatar: avatar || user.avatar,
        });
      } else {
        // Create new user
        user = await this.usersRepo.create({
          email,
          provider,
          providerId,
          name,
          avatar,
          isActive: true, // OAuth users are active by default
        });

        // Generate and save wallet
        await this.createWalletForUser(user.id);
      }
    } else {
      // Update user info if changed
      await this.usersRepo.update(user.id, {
        name: name || user.name,
        avatar: avatar || user.avatar,
      });
    }

    // Get wallet and decrypt private key
    const wallet = await this.walletsRepo.findByUserId(user.id);
    
    if (!wallet) {
      throw new Error('Wallet not found');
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
        provider: user.provider,
      },
    };
  }

  private async createWalletForUser(userId: string) {
    // Generate private key
    const privateKey = this.cryptoService.generatePrivateKey();
    const passphrase = this.cryptoService.generatePassphrase();

    // Encrypt private key
    const encryptedKey = this.cryptoService.encryptWithPassphrase(
      Buffer.from(privateKey, 'hex'),
      passphrase,
    );

    // Encrypt passphrase
    const encryptedPassphrase = this.cryptoService.encryptPassphrase(passphrase);

    // Save wallet
    await this.walletsRepo.create({
      userId,
      ciphertext: encryptedKey.ciphertext,
      iv: encryptedKey.iv,
      tag: encryptedKey.tag,
      passEnc: encryptedPassphrase.ciphertext,
      iv2: encryptedPassphrase.iv,
      tag2: encryptedPassphrase.tag,
    });
  }
}
