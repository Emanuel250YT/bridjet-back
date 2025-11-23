import { IsNotEmpty, IsString, IsNumber, IsOptional, IsEthereumAddress } from 'class-validator';

export class TransferDto {
  @IsNotEmpty()
  @IsEthereumAddress()
  from: string; // Address del que envía

  @IsNotEmpty()
  @IsEthereumAddress()
  to: string; // Address del que recibe

  @IsNotEmpty()
  @IsString()
  amount: string; // Amount en wei/units

  @IsNotEmpty()
  @IsNumber()
  fromChainId: number; // Chain ID de origen (ej: 8453 = Base)

  @IsNotEmpty()
  @IsNumber()
  toChainId: number; // Chain ID de destino

  @IsNotEmpty()
  @IsEthereumAddress()
  fromToken: string; // Token address origen (0xEeee...eEeE para ETH nativo)

  @IsNotEmpty()
  @IsEthereumAddress()
  toToken: string; // Token address destino

  @IsOptional()
  @IsNumber()
  slippage?: number; // Slippage % (default: 1)

  @IsOptional()
  @IsString()
  privateKey?: string; // Optional: para ejecutar automáticamente
}

export class TransferResponseDto {
  type: 'native' | 'swap' | 'bridge'; // Tipo de operación
  chainId: number;
  needsApproval?: boolean;
  approval?: {
    to: string;
    data: string;
    value: string;
  };
  transaction: {
    to: string;
    data: string;
    value: string;
    from: string;
  };
  estimatedGas?: string;
  quote?: any; // Info del quote si es swap/bridge
}
