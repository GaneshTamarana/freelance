import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SellerProfilesController } from './seller-profiles.controller.js';
import { SellerProfilesService } from './seller-profiles.service.js';
import {
  FreelancerProfile,
  FreelancerProfileSchema,
} from '../../database/schemas/freelancer-profile.schema.js';
import {
  FreelanceReview,
  FreelanceReviewSchema,
} from '../../database/schemas/freelance-review.schema.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import {
  SupportTicket,
  SupportTicketSchema,
} from '../support-tickets/schemas/support-ticket.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelancerProfile.name, schema: FreelancerProfileSchema },
      { name: FreelanceReview.name, schema: FreelanceReviewSchema },
      { name: Gig.name, schema: GigSchema },
      { name: User.name, schema: UserSchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
    ]),
    AuthModule,
  ],
  controllers: [SellerProfilesController],
  providers: [SellerProfilesService],
  exports: [SellerProfilesService],
})
export class SellerProfilesModule {}
