import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FreelanceLedgerService } from './freelance-ledger.service.js';
import {
  LedgerTransaction,
  LedgerTransactionSchema,
} from '../../database/schemas/ledger-transaction.schema.js';

import { FreelanceLedgerController } from './freelance-ledger.controller.js';

import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LedgerTransaction.name, schema: LedgerTransactionSchema },
    ]),
    InfrastructureModule,
    SellerProfilesModule,
  ],
  controllers: [FreelanceLedgerController],
  providers: [FreelanceLedgerService],
  exports: [FreelanceLedgerService],
})
export class FreelanceLedgerModule {}
