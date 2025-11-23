import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { OAuthModule } from './oauth/oauth.module';
import { WalletModule } from './wallet/wallet.module';
import { User } from './entities/user.entity';
import { Wallet } from './entities/wallet.entity';
import { Registration } from './entities/registration.entity';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DATABASE_HOST'),
        port: config.get('DATABASE_PORT'),
        username: config.get('DATABASE_USER'),
        password: config.get('DATABASE_PASSWORD'),
        database: config.get('DATABASE_NAME'),
        entities: [User, Wallet, Registration],
        synchronize: true, // Set to false in production
        logging: false,
      }),
      inject: [ConfigService],
    }),

    // Scheduled tasks (cleanup expired registrations)
    ScheduleModule.forRoot(),

    // Feature modules
    AuthModule,
    OAuthModule,
    WalletModule,
  ],
})
export class AppModule {}
