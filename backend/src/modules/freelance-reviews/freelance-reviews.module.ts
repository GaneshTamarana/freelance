import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FreelanceReviewsController } from './freelance-reviews.controller.js';
import { FreelanceReviewsService } from './freelance-reviews.service.js';
import {
  FreelanceReview,
  FreelanceReviewSchema,
} from '../../database/schemas/freelance-review.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import {
  SellerProfile,
  SellerProfileSchema,
} from '../../database/schemas/seller-profile.schema.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelanceReview.name, schema: FreelanceReviewSchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
      { name: SellerProfile.name, schema: SellerProfileSchema },
      { name: Gig.name, schema: GigSchema },
    ]),
    AuthModule,
  ],
  controllers: [FreelanceReviewsController],
  providers: [FreelanceReviewsService],
  exports: [FreelanceReviewsService],
})
export class FreelanceReviewsModule {}
