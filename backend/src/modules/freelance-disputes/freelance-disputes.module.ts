import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FreelanceDisputesController } from './freelance-disputes.controller.js';
import { FreelanceDisputesService } from './freelance-disputes.service.js';
import {
  FreelanceDispute,
  FreelanceDisputeSchema,
} from '../../database/schemas/freelance-dispute.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import {
  LedgerTransaction,
  LedgerTransactionSchema,
} from '../../database/schemas/ledger-transaction.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { FreelanceOrdersModule } from '../freelance-orders/freelance-orders.module.js';
import { FreelanceLedgerModule } from '../freelance-ledger/freelance-ledger.module.js';
import { SocketModule } from '../socket/socket.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelanceDispute.name, schema: FreelanceDisputeSchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
    ]),
    AuthModule,
    FreelanceOrdersModule,
    FreelanceLedgerModule,
    SocketModule,
  ],
  controllers: [FreelanceDisputesController],
  providers: [FreelanceDisputesService],
  exports: [FreelanceDisputesService],
})
export class FreelanceDisputesModule { }
