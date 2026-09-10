import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import {
  UserPreferences,
  UserPreferencesSchema,
} from '../../database/schemas/user-preferences.schema.js';
import {
  UserActivity,
  UserActivitySchema,
} from '../../database/schemas/user-activity.schema.js';
import {
  UserSession,
  UserSessionSchema,
} from '../../database/schemas/user-session.schema.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { MainProfileModule } from '../main-profile/main-profile.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: UserPreferences.name, schema: UserPreferencesSchema },
      { name: UserActivity.name, schema: UserActivitySchema },
      { name: UserSession.name, schema: UserSessionSchema },
    ]),
    InfrastructureModule,
    MainProfileModule,
  ],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
