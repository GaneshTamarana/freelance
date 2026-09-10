import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { RedisModule } from '../../infrastructure/redis/redis.module.js';
import { MailModule } from '../../infrastructure/mail/mail.module.js';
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

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: UserPreferences.name, schema: UserPreferencesSchema },
      { name: UserActivity.name, schema: UserActivitySchema },
      { name: UserSession.name, schema: UserSessionSchema },
    ]),
    PassportModule,
    RedisModule,
    MailModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET environment variable is required');
        }
        return {
          secret: secret,
          signOptions: { expiresIn: '7d' },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
