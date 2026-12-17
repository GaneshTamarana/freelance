import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GigsController, GigsLegacyController } from './gigs.controller.js';
import { GigsService } from './gigs.service.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import {
  FreelancerProfile,
  FreelancerProfileSchema,
} from '../../database/schemas/freelancer-profile.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { StorageModule } from '../../infrastructure/storage/storage.module.js';
import { SocketModule } from '../socket/socket.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Gig.name, schema: GigSchema },
      { name: FreelancerProfile.name, schema: FreelancerProfileSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
    StorageModule,
    SocketModule,
    SellerProfilesModule,
  ],
  controllers: [GigsController, GigsLegacyController],
  providers: [GigsService],
  exports: [GigsService],
})
export class GigsModule {}
