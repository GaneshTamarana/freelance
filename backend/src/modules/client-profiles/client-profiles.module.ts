import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientProfilesController } from './client-profiles.controller.js';
import { ClientProfilesService } from './client-profiles.service.js';
import { ClientProfilesListener } from './client-profiles.listener.js';
import { ClientProfile, ClientProfileSchema } from '../../database/schemas/client-profile.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { FreelanceProjectsModule } from '../freelance-projects/freelance-projects.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ClientProfile.name, schema: ClientProfileSchema },
      { name: User.name, schema: UserSchema },
    ]),
    FreelanceProjectsModule,
    AuthModule,
  ],
  controllers: [ClientProfilesController],
  providers: [ClientProfilesService, ClientProfilesListener],
  exports: [ClientProfilesService],
})
export class ClientProfilesModule {}
