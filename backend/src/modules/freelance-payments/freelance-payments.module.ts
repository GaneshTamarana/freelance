import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import {
  FreelancePaymentsController,
  FreelanceWebhookController,
} from './freelance-payments.controller.js';
import { FreelanceSmokeTestController } from './freelance-smoke-test.controller.js';
import { FreelancePaymentsService } from './freelance-payments.service.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import {
  Proposal,
  ProposalSchema,
} from '../../database/schemas/proposal.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import { FreelanceOrdersModule } from '../freelance-orders/freelance-orders.module.js';
import { ProposalsModule } from '../proposals/proposals.module.js';
import { SocketModule } from '../socket/socket.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Gig.name, schema: GigSchema },
      { name: Proposal.name, schema: ProposalSchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
    ]),
    FreelanceOrdersModule,
    ProposalsModule,
    SocketModule,
    ConfigModule,
  ],
  controllers: [
    FreelancePaymentsController,
    FreelanceWebhookController,
    FreelanceSmokeTestController,
  ],
  providers: [FreelancePaymentsService],
})
export class FreelancePaymentsModule {}
