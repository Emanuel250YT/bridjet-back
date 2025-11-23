import { Injectable } from '@nestjs/common';
import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';
import { ConfigService } from '@nestjs/config';

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  tag: string;
}

@Injectable()
export class CryptoService {
  private readonly serverAesKey: Buffer;

  constructor(private config: ConfigService) {
    const key = this.config.get<string>('SERVER_AES_KEY');
    this.serverAesKey = Buffer.from(key, 'hex');
    
    if (this.serverAesKey.length !== 32) {
      throw new Error('SERVER_AES_KEY must be 32 bytes (64 hex characters)');
    }
  }

  /**
   * Generate a random private key (32 bytes)
   */
  generatePrivateKey(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Generate a random passphrase (32 bytes)
   */
  generatePassphrase(): Buffer {
    return randomBytes(32);
  }

  /**
   * Encrypt data with a passphrase using AES-256-GCM
   */
  encryptWithPassphrase(data: Buffer, passphrase: Buffer): EncryptedData {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', passphrase, iv);
    const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
    const tag = cipher.getAuthTag();

    return {
      ciphertext: ciphertext.toString('hex'),
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
    };
  }

  /**
   * Decrypt data with a passphrase using AES-256-GCM
   */
  decryptWithPassphrase(encrypted: EncryptedData, passphrase: Buffer): Buffer {
    const iv = Buffer.from(encrypted.iv, 'hex');
    const tag = Buffer.from(encrypted.tag, 'hex');
    const ciphertext = Buffer.from(encrypted.ciphertext, 'hex');

    const decipher = createDecipheriv('aes-256-gcm', passphrase, iv);
    decipher.setAuthTag(tag);
    
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  }

  /**
   * Encrypt passphrase with server's AES key
   */
  encryptPassphrase(passphrase: Buffer): EncryptedData {
    return this.encryptWithPassphrase(passphrase, this.serverAesKey);
  }

  /**
   * Decrypt passphrase with server's AES key
   */
  decryptPassphrase(encrypted: EncryptedData): Buffer {
    return this.decryptWithPassphrase(encrypted, this.serverAesKey);
  }

  /**
   * Create payload for magic link (iv2.tag2.passEnc)
   */
  createPassphrasePayload(encrypted: EncryptedData): string {
    return `${encrypted.iv}.${encrypted.tag}.${encrypted.ciphertext}`;
  }

  /**
   * Parse payload from magic link
   */
  parsePassphrasePayload(payload: string): EncryptedData {
    const [iv, tag, ciphertext] = decodeURIComponent(payload).split('.');
    return { iv, tag, ciphertext };
  }
}
