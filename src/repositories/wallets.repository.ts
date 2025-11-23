import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';

@Injectable()
export class WalletsRepository {
  constructor(
    @InjectRepository(Wallet)
    private repo: Repository<Wallet>,
  ) {}

  async create(data: Partial<Wallet>): Promise<Wallet> {
    const wallet = this.repo.create(data);
    return this.repo.save(wallet);
  }

  async findByUserId(userId: string): Promise<Wallet | null> {
    return this.repo.findOne({ where: { userId } });
  }

  async findBySmartAccount(smartAccountAddress: string): Promise<Wallet | null> {
    return this.repo.findOne({ where: { smartAccountAddress } });
  }

  async update(id: string, data: Partial<Wallet>): Promise<void> {
    await this.repo.update(id, data);
  }

  async markDeployed(id: string, smartAccountAddress: string): Promise<void> {
    await this.repo.update(id, { deployed: true, smartAccountAddress });
  }
}
