import { Module } from '@nestjs/common';
import { FreelancePublicProfileController } from './profiles.controller.js';
import { FreelancePublicProfileService } from './profiles.service.js';
import { UsersModule } from '../users/users.module.js';
import { SellerProfilesModule } from '../seller-profiles/seller-profiles.module.js';
import { ClientProfilesModule } from '../client-profiles/client-profiles.module.js';
import { AdminProfilesModule } from '../admin-profiles/admin-profiles.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    UsersModule,
    SellerProfilesModule,
    ClientProfilesModule,
    AdminProfilesModule,
    AuthModule,
  ],
  controllers: [FreelancePublicProfileController],
  providers: [FreelancePublicProfileService],
  exports: [FreelancePublicProfileService],
})
export class FreelancePublicProfileModule {}
