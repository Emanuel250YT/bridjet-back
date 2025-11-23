import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OneInchService } from '../../services/oneinch.service';
import { TransferDto, TransferResponseDto } from '../dto/transfer.dto';

const NATIVE_ETH = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

@Injectable()
export class TransferService {
  constructor(
    private oneInchService: OneInchService,
    private config: ConfigService,
  ) {}

  /**
   * Endpoint universal para transfers
   * - Detecta si es nativo, swap o bridge
   * - Devuelve la transacción lista para firmar
   */
  async prepareTransfer(dto: TransferDto): Promise<TransferResponseDto> {
    const {
      from,
      to,
      amount,
      fromChainId,
      toChainId,
      fromToken,
      toToken,
      slippage = 1,
    } = dto;

    // Normalizar direcciones
    const normalizedFromToken = this.normalizeTokenAddress(fromToken);
    const normalizedToToken = this.normalizeTokenAddress(toToken);

    // CASO 1: Transferencia nativa (misma red, mismo token)
    if (
      fromChainId === toChainId &&
      normalizedFromToken.toLowerCase() === normalizedToToken.toLowerCase()
    ) {
      return this.prepareNativeTransfer(from, to, amount, fromChainId, normalizedFromToken);
    }

    // CASO 2: Swap en la misma red (mismo chain, diferentes tokens)
    if (fromChainId === toChainId && normalizedFromToken !== normalizedToToken) {
      return this.prepareSwap(from, to, amount, fromChainId, normalizedFromToken, normalizedToToken, slippage);
    }

    // CASO 3: Bridge cross-chain (diferentes redes)
    if (fromChainId !== toChainId) {
      return this.prepareBridge(from, to, amount, fromChainId, toChainId, normalizedFromToken, normalizedToToken, slippage);
    }

    throw new HttpException('Invalid transfer parameters', HttpStatus.BAD_REQUEST);
  }

  /**
   * Transferencia nativa (simple send)
   */
  private async prepareNativeTransfer(
    from: string,
    to: string,
    amount: string,
    chainId: number,
    token: string,
  ): Promise<TransferResponseDto> {
    // Si es ETH nativo
    if (this.isNativeToken(token)) {
      return {
        type: 'native',
        chainId,
        needsApproval: false,
        transaction: {
          to,
          data: '0x',
          value: amount,
          from,
        },
        estimatedGas: '21000',
      };
    }

    // Si es ERC20, usar transfer()
    const transferData = this.encodeERC20Transfer(to, amount);

    return {
      type: 'native',
      chainId,
      needsApproval: false, // El usuario debe aprobar antes si es necesario
      transaction: {
        to: token, // El contrato del token
        data: transferData,
        value: '0',
        from,
      },
      estimatedGas: '65000',
    };
  }

  /**
   * Swap en la misma red (usando 1inch)
   */
  private async prepareSwap(
    from: string,
    to: string,
    amount: string,
    chainId: number,
    fromToken: string,
    toToken: string,
    slippage: number,
  ): Promise<TransferResponseDto> {
    try {
      // 1. Obtener quote primero
      const quote = await this.oneInchService.getQuote({
        chainId,
        src: fromToken,
        dst: toToken,
        amount,
        from,
        slippage,
      });

      // 2. Verificar si necesita approval (solo si no es ETH nativo)
      let needsApproval = false;
      let approval = undefined;

      if (!this.isNativeToken(fromToken)) {
        const allowanceCheck = await this.oneInchService.checkAllowance({
          chainId,
          tokenAddress: fromToken,
          walletAddress: from,
        });

        if (BigInt(allowanceCheck.allowance) < BigInt(amount)) {
          needsApproval = true;
          const approvalTx = await this.oneInchService.getApproval({
            chainId,
            tokenAddress: fromToken,
            amount,
          });
          approval = approvalTx;
        }
      }

      // 3. Obtener transacción de swap (enviará al destinatario 'to')
      const swapTx = await this.oneInchService.getSwap({
        chainId,
        src: fromToken,
        dst: toToken,
        amount,
        from,
        slippage,
        receiver: to, // Los tokens van directo al destinatario
      });

      return {
        type: 'swap',
        chainId,
        needsApproval,
        approval,
        transaction: swapTx,
        estimatedGas: swapTx.gas,
        quote,
      };
    } catch (error) {
      console.error('Swap error:', error);
      throw new HttpException(
        `Swap failed: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Bridge cross-chain (usando 1inch Fusion+)
   * Por ahora usa swap en origen + manual transfer
   */
  private async prepareBridge(
    from: string,
    to: string,
    amount: string,
    fromChainId: number,
    toChainId: number,
    fromToken: string,
    toToken: string,
    slippage: number,
  ): Promise<TransferResponseDto> {
    // Bridge real requiere integración con servicios como:
    // - 1inch Fusion+ (cross-chain swaps)
    // - Stargate, LayerZero, Axelar, etc.
    
    // Por ahora, si es el mismo token en diferentes redes:
    if (this.isSameTokenDifferentChain(fromToken, toToken)) {
      throw new HttpException(
        'Cross-chain bridge not yet implemented. Use a bridge service like Stargate or Axelar.',
        HttpStatus.NOT_IMPLEMENTED,
      );
    }

    // Si son diferentes tokens, hacer swap primero en la red origen
    throw new HttpException(
      'Cross-chain swap+bridge requires manual steps. ' +
      'Step 1: Swap on source chain. Step 2: Bridge to destination.',
      HttpStatus.NOT_IMPLEMENTED,
    );
  }

  /**
   * Helpers
   */
  private normalizeTokenAddress(address: string): string {
    // Normalizar ETH nativo
    if (
      address.toLowerCase() === NATIVE_ETH.toLowerCase() ||
      address.toLowerCase() === ZERO_ADDRESS.toLowerCase() ||
      address === '0x'
    ) {
      return NATIVE_ETH;
    }
    return address;
  }

  private isNativeToken(address: string): boolean {
    return (
      address.toLowerCase() === NATIVE_ETH.toLowerCase() ||
      address.toLowerCase() === ZERO_ADDRESS.toLowerCase()
    );
  }

  private isSameTokenDifferentChain(token1: string, token2: string): boolean {
    // Lógica simplificada - en producción usar mapping de tokens cross-chain
    return token1.toLowerCase() === token2.toLowerCase();
  }

  private encodeERC20Transfer(to: string, amount: string): string {
    // ABI encode: transfer(address,uint256)
    const selector = '0xa9059cbb'; // transfer(address,uint256)
    const toAddress = to.slice(2).padStart(64, '0');
    const amountHex = BigInt(amount).toString(16).padStart(64, '0');
    return `${selector}${toAddress}${amountHex}`;
  }
}
