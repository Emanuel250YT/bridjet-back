import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { User } from '../entities/user.entity';
import { Wallet } from '../entities/wallet.entity';
import { Registration } from '../entities/registration.entity';
import { UsersRepository } from '../repositories/users.repository';
import { WalletsRepository } from '../repositories/wallets.repository';
import { RegistrationsRepository } from '../repositories/registrations.repository';
import { MailerService } from '../services/mailer.service';
import { CryptoService } from '../services/crypto.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Wallet, Registration]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    UsersRepository,
    WalletsRepository,
    RegistrationsRepository,
    MailerService,
    CryptoService,
  ],
  exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
