import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OAuthController } from './oauth.controller';
import { OAuthService } from './oauth.service';
import { GoogleStrategy } from './google.strategy';
import { GithubStrategy } from './github.strategy';
import { User } from '../entities/user.entity';
import { Wallet } from '../entities/wallet.entity';
import { UsersRepository } from '../repositories/users.repository';
import { WalletsRepository } from '../repositories/wallets.repository';
import { CryptoService } from '../services/crypto.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Wallet]),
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
  controllers: [OAuthController],
  providers: [
    OAuthService,
    GoogleStrategy,
    GithubStrategy,
    UsersRepository,
    WalletsRepository,
    CryptoService,
  ],
})
export class OAuthModule {}
