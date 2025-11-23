import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface SwapQuote {
  dstAmount: string;
  srcAmount: string;
  protocols?: any[];
  gas?: string;
}

interface SwapTransaction {
  to: string;
  data: string;
  value: string;
  from: string;
  gas?: string;
}

interface ApprovalTransaction {
  to: string;
  data: string;
  value: string;
}

@Injectable()
export class OneInchService {
  private apiKey: string;
  private baseUrl = 'https://api.1inch.dev/swap/v6.0';

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('ONEINCH_API_KEY') || '';
    if (!this.apiKey) {
      console.warn('⚠️  1INCH_API_KEY not configured. Swap/Bridge features will be limited.');
    }
  }

  private async fetchFromOneInch(endpoint: string): Promise<any> {
    if (!this.apiKey) {
      throw new HttpException('1inch API key not configured', HttpStatus.SERVICE_UNAVAILABLE);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('1inch API Error:', error);
      throw new HttpException(
        `1inch API error: ${response.statusText}`,
        response.status,
      );
    }

    return response.json();
  }

  /**
   * Get swap quote (estimación sin ejecutar)
   */
  async getQuote(params: {
    chainId: number;
    src: string;
    dst: string;
    amount: string;
    from: string;
    slippage?: number;
  }): Promise<SwapQuote> {
    const query = new URLSearchParams({
      src: params.src,
      dst: params.dst,
      amount: params.amount,
      from: params.from,
      slippage: (params.slippage || 1).toString(),
      includeProtocols: 'true',
      includeGas: 'true',
    });

    return this.fetchFromOneInch(`/${params.chainId}/quote?${query}`);
  }

  /**
   * Get swap transaction (listo para firmar y enviar)
   */
  async getSwap(params: {
    chainId: number;
    src: string;
    dst: string;
    amount: string;
    from: string;
    slippage?: number;
    receiver?: string;
  }): Promise<SwapTransaction> {
    const query = new URLSearchParams({
      src: params.src,
      dst: params.dst,
      amount: params.amount,
      from: params.from,
      slippage: (params.slippage || 1).toString(),
      disableEstimate: 'false',
      allowPartialFill: 'false',
    });

    if (params.receiver) {
      query.append('receiver', params.receiver);
    }

    const result = await this.fetchFromOneInch(`/${params.chainId}/swap?${query}`);
    return result.tx;
  }

  /**
   * Check if token needs approval
   */
  async checkAllowance(params: {
    chainId: number;
    tokenAddress: string;
    walletAddress: string;
  }): Promise<{ allowance: string }> {
    const query = new URLSearchParams({
      tokenAddress: params.tokenAddress,
      walletAddress: params.walletAddress,
    });

    return this.fetchFromOneInch(`/${params.chainId}/approve/allowance?${query}`);
  }

  /**
   * Get approval transaction
   */
  async getApproval(params: {
    chainId: number;
    tokenAddress: string;
    amount?: string;
  }): Promise<ApprovalTransaction> {
    const query = new URLSearchParams({
      tokenAddress: params.tokenAddress,
    });

    if (params.amount) {
      query.append('amount', params.amount);
    }

    const result = await this.fetchFromOneInch(`/${params.chainId}/approve/transaction?${query}`);
    return result;
  }
}
