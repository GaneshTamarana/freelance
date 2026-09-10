import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';

// Schemas
import { Workroom, WorkroomSchema } from '../../database/schemas/workroom.schema.js';
import { WorkroomMessage, WorkroomMessageSchema } from '../../database/schemas/workroom-message.schema.js';
import { WorkroomActivity, WorkroomActivitySchema } from '../../database/schemas/workroom-activity.schema.js';
import { FreelanceOrder, FreelanceOrderSchema } from '../../database/schemas/freelance-order.schema.js';

// Controllers
import { WorkroomController } from './controllers/workroom.controller.js';
import { WorkroomMessageController } from './controllers/workroom-message.controller.js';

// Services
import { WorkroomService } from './services/workroom.service.js';
import { WorkroomMessageService } from './services/workroom-message.service.js';
import { ActivityService } from './services/activity.service.js';

// Gateways
import { WorkroomGateway } from './gateways/workroom.gateway.js';

// Repositories
import { WorkroomRepository } from './repositories/workroom.repository.js';
import { WorkroomMessageRepository } from './repositories/workroom-message.repository.js';
import { WorkroomActivityRepository } from './repositories/workroom-activity.repository.js';

// Mappers
import { TimelineMapper } from './mappers/timeline.mapper.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Workroom.name, schema: WorkroomSchema },
      { name: WorkroomMessage.name, schema: WorkroomMessageSchema },
      { name: WorkroomActivity.name, schema: WorkroomActivitySchema },
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
    ]),
    AuthModule,
  ],
  controllers: [WorkroomController, WorkroomMessageController],
  providers: [
    WorkroomService,
    WorkroomMessageService,
    ActivityService,
    WorkroomGateway,
    WorkroomRepository,
    WorkroomMessageRepository,
    WorkroomActivityRepository,
    TimelineMapper,
  ],
  exports: [WorkroomService, WorkroomMessageService, ActivityService, WorkroomGateway],
})
export class WorkroomModule {}
