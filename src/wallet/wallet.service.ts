import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPublicClient, http, createWalletClient, Hex, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { polygonMumbai } from 'viem/chains';
import { WalletsRepository } from '../repositories/wallets.repository';

export interface UserOperation {
  sender: string;
  nonce: bigint;
  initCode: Hex;
  callData: Hex;
  callGasLimit: bigint;
  verificationGasLimit: bigint;
  preVerificationGas: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  paymasterAndData: Hex;
  signature: Hex;
}

@Injectable()
export class WalletService {
  private rpcUrl: string;
  private bundlerUrl: string;
  private paymasterUrl: string;
  private entryPointAddress: string;
  private simpleAccountFactory: string;
  private chainId: number;

  constructor(
    private config: ConfigService,
    private walletsRepo: WalletsRepository,
  ) {
    this.rpcUrl = this.config.get<string>('RPC_URL');
    this.bundlerUrl = this.config.get<string>('BUNDLER_URL');
    this.paymasterUrl = this.config.get<string>('PAYMASTER_URL');
    this.entryPointAddress = this.config.get<string>('ENTRY_POINT_ADDRESS');
    this.simpleAccountFactory = this.config.get<string>('SIMPLE_ACCOUNT_FACTORY');
    this.chainId = this.config.get<number>('CHAIN_ID');
  }

  /**
   * Get Smart Account address from private key (deterministic)
   */
  async getSmartAccountAddress(privateKey: string, userId: string): Promise<string> {
    // Remove 0x prefix if present
    const cleanPrivateKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
    const account = privateKeyToAccount(`0x${cleanPrivateKey}` as Hex);

    // Calculate deterministic Smart Account address
    // In production, use proper SimpleAccountFactory.getAddress() call
    const smartAccountAddress = await this.calculateSmartAccountAddress(account.address);

    // Update wallet with smart account address
    const wallet = await this.walletsRepo.findByUserId(userId);
    if (wallet && !wallet.smartAccountAddress) {
      await this.walletsRepo.update(wallet.id, { smartAccountAddress });
    }

    return smartAccountAddress;
  }

  /**
   * Calculate Smart Account address using SimpleAccountFactory
   */
  private async calculateSmartAccountAddress(ownerAddress: string): Promise<string> {
    const publicClient = createPublicClient({
      chain: polygonMumbai,
      transport: http(this.rpcUrl),
    });

    try {
      // Call SimpleAccountFactory.getAddress(owner, salt)
      const smartAccountAddress = await publicClient.readContract({
        address: this.simpleAccountFactory as Hex,
        abi: [
          {
            inputs: [
              { name: 'owner', type: 'address' },
              { name: 'salt', type: 'uint256' },
            ],
            name: 'getAddress',
            outputs: [{ name: '', type: 'address' }],
            stateMutability: 'view',
            type: 'function',
          },
        ],
        functionName: 'getAddress',
        args: [ownerAddress as Hex, 0n], // salt = 0
      });

      return smartAccountAddress as string;
    } catch (error) {
      console.error('Error calculating smart account address:', error);
      throw error;
    }
  }

  /**
   * Get balance of Smart Account
   */
  async getBalance(smartAccountAddress: string): Promise<string> {
    const publicClient = createPublicClient({
      chain: polygonMumbai,
      transport: http(this.rpcUrl),
    });

    const balance = await publicClient.getBalance({
      address: smartAccountAddress as Hex,
    });

    return balance.toString();
  }

  /**
   * Send a transaction via UserOperation
   */
  async sendUserOperation(
    privateKey: string,
    to: string,
    value: string,
    data: string = '0x',
  ): Promise<string> {
    const cleanPrivateKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
    const account = privateKeyToAccount(`0x${cleanPrivateKey}` as Hex);

    // Get Smart Account address
    const smartAccountAddress = await this.calculateSmartAccountAddress(account.address);

    // Build UserOperation
    const userOp = await this.buildUserOperation(
      smartAccountAddress,
      to,
      value,
      data,
    );

    // Sign UserOperation
    const signedUserOp = await this.signUserOperation(userOp, account);

    // Send to Bundler
    const userOpHash = await this.sendToBundler(signedUserOp);

    return userOpHash;
  }

  private async buildUserOperation(
    sender: string,
    to: string,
    value: string,
    data: string,
  ): Promise<Partial<UserOperation>> {
    const publicClient = createPublicClient({
      chain: polygonMumbai,
      transport: http(this.rpcUrl),
    });

    // Get nonce from EntryPoint
    const nonce = await this.getNonce(sender);

    // Check if account is deployed
    const code = await publicClient.getBytecode({ address: sender as Hex });
    const isDeployed = code && code !== '0x';

    // Build callData for execute(to, value, data)
    const callData = this.encodeExecuteCallData(to, value, data);

    // Build initCode if not deployed
    const initCode = isDeployed
      ? '0x'
      : await this.buildInitCode(sender);

    // Estimate gas
    const { callGasLimit, verificationGasLimit, preVerificationGas } = 
      await this.estimateGas();

    // Get gas prices
    const feeData = await publicClient.estimateFeesPerGas();

    return {
      sender,
      nonce,
      initCode: initCode as Hex,
      callData: callData as Hex,
      callGasLimit,
      verificationGasLimit,
      preVerificationGas,
      maxFeePerGas: feeData.maxFeePerGas || 0n,
      maxPriorityFeePerGas: feeData.maxPriorityFeePerGas || 0n,
      paymasterAndData: '0x', // Add paymaster if needed
      signature: '0x', // Will be filled after signing
    };
  }

  private encodeExecuteCallData(to: string, value: string, data: string): string {
    // ABI encode execute(address,uint256,bytes)
    // Simplified - use viem's encodeFunctionData in production
    const iface = '0xb61d27f6'; // execute selector
    const params = [
      to.padStart(64, '0').slice(-64),
      BigInt(value).toString(16).padStart(64, '0'),
      '60', // offset to data
      data.length.toString(16).padStart(64, '0'),
      data.slice(2) || '',
    ].join('');
    
    return `${iface}${params}`;
  }

  private async buildInitCode(owner: string): Promise<string> {
    // SimpleAccountFactory.createAccount(owner, salt)
    // factory address + encoded function call
    const selector = '0x5fbfb9cf'; // createAccount selector
    const params = [
      owner.slice(2).padStart(64, '0'),
      '0'.padStart(64, '0'), // salt = 0
    ].join('');
    
    return `${this.simpleAccountFactory}${selector.slice(2)}${params}`;
  }

  private async getNonce(sender: string): Promise<bigint> {
    const publicClient = createPublicClient({
      chain: polygonMumbai,
      transport: http(this.rpcUrl),
    });

    try {
      const nonce = await publicClient.readContract({
        address: this.entryPointAddress as Hex,
        abi: [
          {
            inputs: [
              { name: 'sender', type: 'address' },
              { name: 'key', type: 'uint192' },
            ],
            name: 'getNonce',
            outputs: [{ name: '', type: 'uint256' }],
            stateMutability: 'view',
            type: 'function',
          },
        ],
        functionName: 'getNonce',
        args: [sender as Hex, 0n],
      });

      return nonce as bigint;
    } catch (error) {
      return 0n;
    }
  }

  private async estimateGas() {
    // Simplified gas estimation
    return {
      callGasLimit: 100000n,
      verificationGasLimit: 150000n,
      preVerificationGas: 21000n,
    };
  }

  private async signUserOperation(
    userOp: Partial<UserOperation>,
    account: any,
  ): Promise<UserOperation> {
    // Hash the UserOperation
    const userOpHash = this.getUserOpHash(userOp);

    // Sign with private key
    const signature = await account.signMessage({
      message: { raw: userOpHash as Hex },
    });

    return {
      ...userOp,
      signature,
    } as UserOperation;
  }

  private getUserOpHash(userOp: Partial<UserOperation>): string {
    // Simplified - use proper EIP-4337 UserOperation hash in production
    const packed = JSON.stringify(userOp);
    return `0x${Buffer.from(packed).toString('hex')}`;
  }

  private async sendToBundler(userOp: UserOperation): Promise<string> {
    // Send UserOperation to Bundler via eth_sendUserOperation
    const response = await fetch(this.bundlerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_sendUserOperation',
        params: [userOp, this.entryPointAddress],
      }),
    });

    const result = await response.json();
    
    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.result; // UserOperation hash
  }

  /**
   * Get UserOperation receipt
   */
  async getUserOpReceipt(userOpHash: string): Promise<any> {
    const response = await fetch(this.bundlerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getUserOperationReceipt',
        params: [userOpHash],
      }),
    });

    const result = await response.json();
    return result.result;
  }
}
