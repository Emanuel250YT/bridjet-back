/**
 * Example: Using Bridjet Backend with ethers.js
 * 
 * This example shows how to integrate the Bridjet backend
 * with a frontend application using ethers.js v6
 */

import { ethers } from 'ethers';

const API_URL = 'http://localhost:4000/api';

// Types
interface RegisterResponse {
  ok: boolean;
  message: string;
}

interface ActivateResponse {
  privateKey: string;
  email: string;
  userId: string;
}

interface LoginResponse {
  accessToken: string;
  privateKey: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}

interface SmartAccountResponse {
  smartAccountAddress: string;
  userId: string;
  email: string;
}

// API Client Class
class BridjetClient {
  private apiUrl: string;
  private token: string | null = null;
  private privateKey: string | null = null;

  constructor(apiUrl: string = API_URL) {
    this.apiUrl = apiUrl;
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('bridjet_token');
      this.privateKey = localStorage.getItem('bridjet_privateKey');
    }
  }

  private saveToStorage() {
    if (typeof window !== 'undefined' && this.token && this.privateKey) {
      localStorage.setItem('bridjet_token', this.token);
      localStorage.setItem('bridjet_privateKey', this.privateKey);
    }
  }

  private clearStorage() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('bridjet_token');
      localStorage.removeItem('bridjet_privateKey');
    }
  }

  // Register new user
  async register(email: string): Promise<RegisterResponse> {
    const response = await fetch(`${this.apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    return response.json();
  }

  // Activate account from magic link
  async activate(token: string, p: string): Promise<ActivateResponse> {
    const response = await fetch(
      `${this.apiUrl}/auth/activate?token=${token}&p=${encodeURIComponent(p)}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Activation failed');
    }

    const data = await response.json();
    this.privateKey = data.privateKey;
    return data;
  }

  // Set password after activation
  async setPassword(email: string, password: string): Promise<{ accessToken: string }> {
    if (!this.privateKey) {
      throw new Error('Private key not found. Please activate account first.');
    }

    const response = await fetch(`${this.apiUrl}/auth/set-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, privateKey: this.privateKey }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Setting password failed');
    }

    const data = await response.json();
    this.token = data.accessToken;
    this.saveToStorage();
    return data;
  }

  // Login with email/password
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${this.apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    const data = await response.json();
    this.token = data.accessToken;
    this.privateKey = data.privateKey;
    this.saveToStorage();
    return data;
  }

  // Logout
  logout() {
    this.token = null;
    this.privateKey = null;
    this.clearStorage();
  }

  // Get Smart Account address
  async getSmartAccount(): Promise<SmartAccountResponse> {
    if (!this.token || !this.privateKey) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${this.apiUrl}/wallet/account`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ privateKey: this.privateKey }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get smart account');
    }

    return response.json();
  }

  // Get wallet balance
  async getBalance(smartAccountAddress: string): Promise<string> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${this.apiUrl}/wallet/balance`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ smartAccountAddress }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get balance');
    }

    const data = await response.json();
    return data.balance;
  }

  // Send transaction via UserOperation
  async sendTransaction(
    to: string,
    value: string,
    data: string = '0x'
  ): Promise<string> {
    if (!this.token || !this.privateKey) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${this.apiUrl}/wallet/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        privateKey: this.privateKey,
        to,
        value,
        data,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Transaction failed');
    }

    const result = await response.json();
    return result.userOpHash;
  }

  // Get transaction receipt
  async getReceipt(userOpHash: string): Promise<any> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(`${this.apiUrl}/wallet/receipt`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userOpHash }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to get receipt');
    }

    const data = await response.json();
    return data.receipt;
  }

  // Get ethers Wallet instance
  getEthersWallet(): ethers.Wallet {
    if (!this.privateKey) {
      throw new Error('Private key not available');
    }
    return new ethers.Wallet(this.privateKey);
  }

  // Get current private key
  getPrivateKey(): string | null {
    return this.privateKey;
  }

  // Check if authenticated
  isAuthenticated(): boolean {
    return !!(this.token && this.privateKey);
  }
}

// Usage Examples
async function exampleUsage() {
  const client = new BridjetClient();

  try {
    // Example 1: Register and activate
    console.log('Registering user...');
    await client.register('user@example.com');
    console.log('Check your email for activation link!');

    // After clicking magic link, you'll have token and p parameters
    // const urlParams = new URLSearchParams(window.location.search);
    // const token = urlParams.get('token');
    // const p = urlParams.get('p');
    // await client.activate(token!, p!);
    // await client.setPassword('user@example.com', 'SecurePass123!');

    // Example 2: Login
    console.log('Logging in...');
    const loginData = await client.login('user@example.com', 'SecurePass123!');
    console.log('Logged in:', loginData.user);

    // Example 3: Get Smart Account
    console.log('Getting Smart Account...');
    const account = await client.getSmartAccount();
    console.log('Smart Account Address:', account.smartAccountAddress);

    // Example 4: Get Balance
    const balance = await client.getBalance(account.smartAccountAddress);
    console.log('Balance:', ethers.formatEther(balance), 'ETH');

    // Example 5: Send Transaction
    console.log('Sending transaction...');
    const userOpHash = await client.sendTransaction(
      '0xRecipientAddress...',
      ethers.parseEther('0.1').toString(),
      '0x'
    );
    console.log('UserOp Hash:', userOpHash);

    // Example 6: Wait for receipt
    let receipt = null;
    while (!receipt) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      receipt = await client.getReceipt(userOpHash);
    }
    console.log('Transaction confirmed!', receipt);

    // Example 7: Use ethers.js directly
    const wallet = client.getEthersWallet();
    console.log('EOA Address:', wallet.address);

    // Sign a message
    const message = 'Hello Bridjet!';
    const signature = await wallet.signMessage(message);
    console.log('Signature:', signature);

  } catch (error) {
    console.error('Error:', error);
  }
}

// React Hook Example
function useBridjet() {
  const [client] = React.useState(() => new BridjetClient());
  const [isAuthenticated, setIsAuthenticated] = React.useState(client.isAuthenticated());
  const [smartAccount, setSmartAccount] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (client.isAuthenticated()) {
      client.getSmartAccount().then(account => {
        setSmartAccount(account.smartAccountAddress);
      });
    }
  }, [client, isAuthenticated]);

  const login = async (email: string, password: string) => {
    await client.login(email, password);
    setIsAuthenticated(true);
  };

  const logout = () => {
    client.logout();
    setIsAuthenticated(false);
    setSmartAccount(null);
  };

  const sendTransaction = async (to: string, value: string) => {
    return client.sendTransaction(to, value);
  };

  return {
    client,
    isAuthenticated,
    smartAccount,
    login,
    logout,
    sendTransaction,
  };
}

// Export
export { BridjetClient, exampleUsage, useBridjet };
