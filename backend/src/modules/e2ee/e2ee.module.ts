import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { E2eeService } from './e2ee.service.js';
import { E2eeController } from './e2ee.controller.js';
import {
  UserKeyBundle,
  UserKeyBundleSchema,
} from './schemas/key-bundle.schema.js';
import {
  UserWrappedKey,
  UserWrappedKeySchema,
} from './schemas/user-wrapped-key.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: UserKeyBundle.name, schema: UserKeyBundleSchema },
      { name: UserWrappedKey.name, schema: UserWrappedKeySchema },
    ]),
  ],
  controllers: [E2eeController],
  providers: [E2eeService],
  exports: [E2eeService],
})
export class E2eeModule {}
