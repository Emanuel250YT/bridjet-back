import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RegistrationsRepository } from '../repositories/registrations.repository';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private registrationsRepo: RegistrationsRepository) {}

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredRegistrations() {
    this.logger.log('Running cleanup of expired registrations...');
    
    try {
      await this.registrationsRepo.deleteExpired();
      this.logger.log('Expired registrations cleaned up successfully');
    } catch (error) {
      this.logger.error('Error cleaning up expired registrations:', error);
    }
  }
}
