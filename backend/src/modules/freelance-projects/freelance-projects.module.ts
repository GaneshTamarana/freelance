import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FreelanceProjectsController } from './freelance-projects.controller.js';
import { FreelanceProjectsService } from './freelance-projects.service.js';
import {
  FreelanceProject,
  FreelanceProjectSchema,
} from '../../database/schemas/freelance-project.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import {
  FreelanceReview,
  FreelanceReviewSchema,
} from '../../database/schemas/freelance-review.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import {
  ClientProfile,
  ClientProfileSchema,
} from '../../database/schemas/client-profile.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelanceProject.name, schema: FreelanceProjectSchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
      { name: FreelanceReview.name, schema: FreelanceReviewSchema },
      { name: User.name, schema: UserSchema },
      { name: ClientProfile.name, schema: ClientProfileSchema },
    ]),
    AuthModule,
  ],
  controllers: [FreelanceProjectsController],
  providers: [FreelanceProjectsService],
  exports: [FreelanceProjectsService],
})
export class FreelanceProjectsModule {}
