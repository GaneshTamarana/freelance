import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StorageModule } from '../../infrastructure/storage/storage.module.js';
import { FreelanceOrdersController } from './freelance-orders.controller.js';
import { FreelanceOrdersService } from './freelance-orders.service.js';
import {
  FreelanceOrder,
  FreelanceOrderSchema,
} from '../../database/schemas/freelance-order.schema.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import {
  FreelancerProfile,
  FreelancerProfileSchema,
} from '../../database/schemas/freelancer-profile.schema.js';
import {
  ClientProfile,
  ClientProfileSchema,
} from '../../database/schemas/client-profile.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { SocketModule } from '../socket/socket.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { FreelanceLedgerModule } from '../freelance-ledger/freelance-ledger.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { MessagesModule } from '../messages/messages.module.js';
import { FreelanceContractsModule } from '../freelance-contracts/freelance-contracts.module.js';
import { WorkroomModule } from '../freelance-workroom/workroom.module.js';
import {
  LedgerTransaction,
  LedgerTransactionSchema,
} from '../../database/schemas/ledger-transaction.schema.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import {
  FailedRefund,
  FailedRefundSchema,
} from '../../database/schemas/failed-refund.schema.js';
import {
  FreelanceWorkroomMessage,
  FreelanceWorkroomMessageSchema,
} from '../../database/schemas/freelance-workroom-message.schema.js';
import {
  FreelanceActivityLog,
  FreelanceActivityLogSchema,
} from '../../database/schemas/freelance-activity-log.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FreelanceOrder.name, schema: FreelanceOrderSchema },
      { name: Gig.name, schema: GigSchema },
      { name: FreelancerProfile.name, schema: FreelancerProfileSchema },
      { name: ClientProfile.name, schema: ClientProfileSchema },
      { name: User.name, schema: UserSchema },
      { name: LedgerTransaction.name, schema: LedgerTransactionSchema },
      { name: FailedRefund.name, schema: FailedRefundSchema },
      {
        name: FreelanceWorkroomMessage.name,
        schema: FreelanceWorkroomMessageSchema,
      },
      { name: FreelanceActivityLog.name, schema: FreelanceActivityLogSchema },
    ]),
    StorageModule,
    AuthModule,
    SocketModule,
    FreelanceLedgerModule,
    NotificationModule,
    forwardRef(() => ConversationsModule),
    forwardRef(() => MessagesModule),
    FreelanceContractsModule,
    SellerProfilesModule,
    WorkroomModule,
  ],
  controllers: [FreelanceOrdersController],
  providers: [FreelanceOrdersService],
  exports: [FreelanceOrdersService],
})
export class FreelanceOrdersModule {}
