import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SavedGigsController } from './saved-gigs.controller.js';
import { SavedGigsService } from './saved-gigs.service.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Gig.name, schema: GigSchema },
    ]),
    AuthModule,
  ],
  controllers: [SavedGigsController],
  providers: [SavedGigsService],
  exports: [SavedGigsService],
})
export class SavedGigsModule {}
