import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { FreelanceProject, FreelanceProjectSchema } from '../../database/schemas/freelance-project.schema.js';
import { Gig, GigSchema } from '../../database/schemas/gig.schema.js';
import { RedisModule } from '../../infrastructure/redis/redis.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: FreelanceProject.name, schema: FreelanceProjectSchema },
      { name: Gig.name, schema: GigSchema },
    ]),
    RedisModule,
  ],
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
