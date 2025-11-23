import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { User } from '../entities/user.entity';
import { WalletService } from './wallet.service';
import { TransferService } from './services/transfer.service';
import { TransferDto } from './dto/transfer.dto';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(
    private walletService: WalletService,
    private transferService: TransferService,
  ) {}

  @Get('account')
  async getAccount(
    @CurrentUser() user: User,
    @Body() body: { privateKey: string },
  ) {
    const smartAccountAddress = await this.walletService.getSmartAccountAddress(
      body.privateKey,
      user.id,
    );

    return {
      smartAccountAddress,
      userId: user.id,
      email: user.email,
    };
  }

  @Get('balance')
  async getBalance(@Body() body: { smartAccountAddress: string }) {
    const balance = await this.walletService.getBalance(body.smartAccountAddress);

    return {
      balance,
      smartAccountAddress: body.smartAccountAddress,
    };
  }

  @Post('send')
  async send(
    @CurrentUser() user: User,
    @Body() body: {
      privateKey: string;
      to: string;
      value: string;
      data?: string;
    },
  ) {
    const { privateKey, to, value, data } = body;

    const userOpHash = await this.walletService.sendUserOperation(
      privateKey,
      to,
      value,
      data || '0x',
    );

    return {
      userOpHash,
      message: 'UserOperation sent successfully',
    };
  }

  @Get('receipt')
  async getReceipt(@Body() body: { userOpHash: string }) {
    const receipt = await this.walletService.getUserOpReceipt(body.userOpHash);

    return {
      receipt,
      userOpHash: body.userOpHash,
    };
  }

  /**
   * 🚀 NUEVO: Endpoint universal para transfers/swaps/bridge
   * Detecta automáticamente qué tipo de operación hacer
   * 
   * ⚠️ Sin autenticación: solo prepara transacciones para el frontend
   * El frontend es responsable de firmar y ejecutar con la wallet del usuario
   */
  @Post('transfer')
  @UseGuards() // Sin guards - acceso público
  async transfer(@Body() dto: TransferDto) {
    return this.transferService.prepareTransfer(dto);
  }
}
