import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseAdminService } from './firebase-admin.service.js';
import { FirebaseStorageService } from './firebase-storage.service.js';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [FirebaseAdminService, FirebaseStorageService],
  exports: [FirebaseAdminService, FirebaseStorageService],
})
export class FirebaseModule {}
