import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MainProfileController } from './main-profile.controller.js';
import { MainProfileService } from './main-profile.service.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { UserPreferences, UserPreferencesSchema } from '../../database/schemas/user-preferences.schema.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { SocialModule } from '../social/social.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: UserPreferences.name, schema: UserPreferencesSchema },
    ]),
    InfrastructureModule,
    SocialModule,
  ],
  controllers: [MainProfileController],
  providers: [MainProfileService],
  exports: [MainProfileService],
})
export class MainProfileModule {}
