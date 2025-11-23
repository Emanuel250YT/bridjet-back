import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { TransferService } from './services/transfer.service';
import { Wallet } from '../entities/wallet.entity';
import { WalletsRepository } from '../repositories/wallets.repository';
import { OneInchService } from '../services/oneinch.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Wallet]),
    AuthModule,
  ],
  controllers: [WalletController],
  providers: [
    WalletService,
    WalletsRepository,
    TransferService,
    OneInchService,
  ],
  exports: [WalletService, TransferService],
})
export class WalletModule {}
