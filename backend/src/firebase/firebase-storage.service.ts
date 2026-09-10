import { Injectable, Logger } from '@nestjs/common';
import { FirebaseAdminService } from './firebase-admin.service.js';
import { Storage } from 'firebase-admin/storage';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FirebaseStorageService {
  private readonly logger = new Logger(FirebaseStorageService.name);
  private storage: Storage | null = null;

  constructor(private firebaseAdmin: FirebaseAdminService) {
    this.storage = this.firebaseAdmin.getStorage();
  }

  private getStorageInstance(): Storage {
    if (!this.storage) {
      this.storage = this.firebaseAdmin.getStorage();
    }
    if (!this.storage) {
      throw new Error(
        'Firebase Storage is not initialized. Check your Firebase credentials in .env',
      );
    }
    return this.storage;
  }

  async uploadFile(
    file: Buffer,
    destination: string,
    contentType: string,
  ): Promise<{ url: string; fileName: string; fileSize: number }> {
    const bucket = this.getStorageInstance().bucket();
    const fileHandle = bucket.file(destination);

    await fileHandle.save(file, {
      metadata: {
        contentType,
      },
      public: true,
    });

    // Make the file public and get URL
    await fileHandle.makePublic();
    const url = `https://storage.googleapis.com/${bucket.name}/${destination}`;

    return {
      url,
      fileName: destination.split('/').pop() || 'file',
      fileSize: file.length,
    };
  }

  async uploadStream(
    fileStream: NodeJS.ReadableStream,
    destination: string,
    contentType: string,
  ): Promise<{ url: string; fileName: string; fileSize: number }> {
    const bucket = this.getStorageInstance().bucket();
    const fileHandle = bucket.file(destination);

    return new Promise((resolve, reject) => {
      const stream = fileHandle.createWriteStream({
        metadata: {
          contentType,
        },
        public: true,
        resumable: false,
      });

      let size = 0;
      fileStream.on('data', (chunk) => {
        size += chunk.length;
      });

      stream.on('error', (err) => {
        this.logger.error(`Upload to Firebase failed: ${err.message}`);
        reject(err);
      });

      stream.on('finish', async () => {
        try {
          await fileHandle.makePublic();
          const url = `https://storage.googleapis.com/${bucket.name}/${destination}`;
          resolve({
            url,
            fileName: destination.split('/').pop() || 'file',
            fileSize: size,
          });
        } catch (err) {
          reject(err);
        }
      });

      fileStream.pipe(stream);
    });
  }

  async deleteFile(destination: string): Promise<void> {
    if (!this.storage) return;
    try {
      const bucket = this.storage.bucket();
      await bucket.file(destination).delete();
    } catch (error) {
      this.logger.error(`Delete from Firebase failed: ${error.message}`);
    }
  }
}
