import { IsNotEmpty, IsEthereumAddress, IsString, IsOptional } from 'class-validator';

export class GetAccountDto {
  @IsNotEmpty()
  @IsString()
  privateKey: string;
}

export class GetBalanceDto {
  @IsNotEmpty()
  @IsEthereumAddress()
  smartAccountAddress: string;
}

export class SendTransactionDto {
  @IsNotEmpty()
  @IsString()
  privateKey: string;

  @IsNotEmpty()
  @IsEthereumAddress()
  to: string;

  @IsNotEmpty()
  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  data?: string;
}

export class GetReceiptDto {
  @IsNotEmpty()
  @IsString()
  userOpHash: string;
}
