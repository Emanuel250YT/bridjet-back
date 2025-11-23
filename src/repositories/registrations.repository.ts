import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Registration } from '../entities/registration.entity';

@Injectable()
export class RegistrationsRepository {
  constructor(
    @InjectRepository(Registration)
    private repo: Repository<Registration>,
  ) {}

  async create(data: Partial<Registration>): Promise<Registration> {
    const registration = this.repo.create(data);
    return this.repo.save(registration);
  }

  async findByToken(tokenId: string): Promise<Registration | null> {
    return this.repo.findOne({ where: { tokenId } });
  }

  async markUsed(tokenId: string): Promise<void> {
    await this.repo.update({ tokenId }, { used: true });
  }

  async deleteExpired(): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .delete()
      .where('expiresAt < :now', { now: new Date() })
      .execute();
  }
}
