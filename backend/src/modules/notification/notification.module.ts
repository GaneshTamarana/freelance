import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Notification,
  NotificationSchema,
} from '../../database/schemas/notification.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { NotificationService } from './notification.service.js';
import { PushNotificationService } from './push-notification.service.js';
import { NotificationGateway } from './notification.gateway.js';
import { NotificationListener } from './notification.listener.js';
import { InfrastructureModule } from '../../infrastructure/infrastructure.module.js';
import { UsersModule } from '../users/users.module.js';
import { NotificationController } from './notification.controller.js';
import { AuthModule } from '../auth/auth.module.js';
import { FirebaseModule } from '../../firebase/firebase.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: User.name, schema: UserSchema },
    ]),
    InfrastructureModule,
    UsersModule,
    AuthModule,
    FirebaseModule,
  ],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    PushNotificationService,
    NotificationGateway,
    NotificationListener,
  ],
  exports: [NotificationService, PushNotificationService],
})
export class NotificationModule {}
