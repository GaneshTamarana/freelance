import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert, getApps, App } from 'firebase-admin/app';
import { getMessaging, Messaging } from 'firebase-admin/messaging';
import { getStorage, Storage } from 'firebase-admin/storage';

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseAdminService.name);
  private app: App | null = null;

  constructor(private configService: ConfigService) {
    this.initialize();
  }

  onModuleInit() {
    // Already initialized in constructor
  }

  private initialize() {
    try {
      const storageBucket = this.configService.get<string>(
        'FIREBASE_STORAGE_BUCKET',
      );
      const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID');
      const clientEmail = this.configService.get<string>(
        'FIREBASE_CLIENT_EMAIL',
      );
      const privateKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY');

      // Check if already initialized
      const apps = getApps();
      if (apps.length > 0) {
        this.app = apps[0];
        this.logger.log(
          'Firebase Admin SDK already initialized, reusing instance.',
        );
        return;
      }

      if (!projectId || !clientEmail || !privateKey) {
        this.logger.warn(
          'Firebase Admin SDK credentials not fully configured. Push notifications and storage will be disabled. ' +
            'Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY env vars.',
        );
        return;
      }

      // Replace escaped newlines (common in env var storage) and strip quotes
      const formattedPrivateKey = privateKey
        .trim()
        .replace(/^["']|["']$/g, '')
        .replace(/\\n/g, '\n');

      const bucketToUse = storageBucket || `${projectId}.appspot.com`;
      this.logger.log(`Initializing Firebase with bucket: [${bucketToUse}]`);
      this.app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: formattedPrivateKey,
        }),
        storageBucket: bucketToUse,
      });

      this.logger.log('Firebase Admin SDK initialized successfully.');
    } catch (error) {
      this.logger.error('Failed to initialize Firebase Admin SDK:', error);
    }
  }

  getMessaging(): Messaging | null {
    if (!this.app) return null;
    return getMessaging(this.app);
  }

  getStorage(): Storage | null {
    if (!this.app) return null;
    return getStorage(this.app);
  }

  isInitialized(): boolean {
    return this.app !== null;
  }
}
