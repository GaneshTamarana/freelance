import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FreelanceOrdersService } from '../freelance-orders/freelance-orders.service.js';
import { SellerProfilesService } from '../seller-profiles/seller-profiles.service.js';
import { FreelanceLedgerService } from '../freelance-ledger/freelance-ledger.service.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { FreelanceContractsService } from '../freelance-contracts/freelance-contracts.service.js';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly ordersService: FreelanceOrdersService,
    private readonly sellerService: SellerProfilesService,
    private readonly ledgerService: FreelanceLedgerService,
    private readonly redis: RedisService,
    private readonly contractsService: FreelanceContractsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async runDailyMaintenance() {
    const lockKey = 'lock:scheduler:daily-maintenance';
    // TTL: 1h safety net if the job crashes mid-run; released explicitly on success
    const acquired = await this.redis.set(lockKey, 'locked', 3600, 'NX');
    if (!acquired) {
      this.logger.log(
        '[Scheduler] Daily maintenance lock already held. Skipping this instance.',
      );
      return;
    }

    this.logger.log('[Scheduler] Starting daily maintenance jobs...');
    try {
      await this.ordersService.processAutoAccepts();
      await this.ordersService.checkAtRiskMilestones();
      await this.sellerService.evaluateSellerLevelUps();
      await this.ledgerService.clearPendingFunds();
      await this.ordersService.processOrderExpirations();
      await this.ordersService.retryFailedRefunds();
      this.logger.log(
        '[Scheduler] Daily maintenance jobs completed successfully.',
      );
    } catch (err) {
      this.logger.error(
        `[Scheduler] Critical error during daily maintenance: ${err.message}`,
      );
    } finally {
      // Release lock immediately so the next run is not blocked by a stale TTL
      await this.redis.del(lockKey).catch(() => {});
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async runHourlyChecks() {
    const lockKey = 'lock:scheduler:hourly-checks';
    // TTL: 10m safety net; released explicitly on completion
    const acquired = await this.redis.set(lockKey, 'locked', 600, 'NX');
    if (!acquired) return;

    this.logger.log('[Scheduler] Starting hourly health checks...');
    try {
      await this.ordersService.checkAtRiskMilestones();
      await this.ordersService.processOrderExpirations();
      await this.contractsService.expireStalePendingContracts();
    } catch (err) {
      this.logger.error(`[Scheduler] Hourly check error: ${err.message}`);
    } finally {
      await this.redis.del(lockKey).catch(() => {});
    }
  }
}
