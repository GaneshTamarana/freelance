import { Module, Global, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Activity,
  ActivitySchema,
} from '../../database/schemas/activity.schema.js';
import { ActivityService } from './activity.service.js';
import { ActivityController } from './activity.controller.js';
import { SocketModule } from '../socket/socket.module.js';
import { NotificationModule } from '../notification/notification.module.js';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Activity.name, schema: ActivitySchema },
    ]),
    forwardRef(() => SocketModule),
    forwardRef(() => NotificationModule),
  ],
  controllers: [ActivityController],
  providers: [ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}
