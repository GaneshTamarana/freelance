import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { FreelanceOrdersModule } from '../freelance-orders/freelance-orders.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';
import { FreelanceLedgerModule } from '../freelance-ledger/freelance-ledger.module.js';
import { FreelanceContractsModule } from '../freelance-contracts/freelance-contracts.module.js';
import { SchedulerService } from './scheduler.service.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    FreelanceOrdersModule,
    SellerProfilesModule,
    FreelanceLedgerModule,
    FreelanceContractsModule,
  ],
  providers: [SchedulerService],
})
export class SchedulerModule {}
