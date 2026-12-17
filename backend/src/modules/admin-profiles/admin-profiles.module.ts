import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminProfilesController } from './admin-profiles.controller.js';
import { AdminProfilesService } from './admin-profiles.service.js';
import {
  AdminProfile,
  AdminProfileSchema,
} from '../../database/schemas/admin-profile.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AdminProfile.name, schema: AdminProfileSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
  ],
  controllers: [AdminProfilesController],
  providers: [AdminProfilesService],
  exports: [AdminProfilesService],
})
export class AdminProfilesModule {}
