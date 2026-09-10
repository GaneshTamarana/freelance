import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProposalsController } from './proposals.controller.js';
import { ProposalsService } from './proposals.service.js';
import {
  Proposal,
  ProposalSchema,
} from '../../database/schemas/proposal.schema.js';
import {
  FreelanceProject,
  FreelanceProjectSchema,
} from '../../database/schemas/freelance-project.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { FreelanceOrdersModule } from '../freelance-orders/freelance-orders.module.js';
import { FreelanceContractsModule } from '../freelance-contracts/freelance-contracts.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Proposal.name, schema: ProposalSchema },
      { name: FreelanceProject.name, schema: FreelanceProjectSchema },
    ]),
    AuthModule,
    FreelanceOrdersModule,
    FreelanceContractsModule,
    SellerProfilesModule,
  ],
  controllers: [ProposalsController],
  providers: [ProposalsService],
  exports: [ProposalsService],
})
export class ProposalsModule {}
