import { Injectable, BadRequestException } from '@nestjs/common';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';

export enum StorageProvider {
  CLOUDINARY = 'cloudinary',
  FIREBASE = 'firebase',
}

export interface UploadResult {
  type: 'image' | 'audio' | 'file';
  storageProvider: StorageProvider;
  url: string;
  thumbnailUrl?: string;
  mimeType: string;
  fileName: string;
  fileSize: number;
  duration?: number;
  width?: number;
  height?: number;
}

@Injectable()
export class UploadService {
  private readonly ALLOWED_IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/heic',
    'image/heif',
    'image/avif',
    'image/bmp',
    'image/x-icon',
    'image/vnd.microsoft.icon',
  ];
  private readonly ALLOWED_AUDIO_TYPES = [
    'audio/mpeg',
    'audio/wav',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/ogg',
    'audio/webm',
    'audio/mp3',
    'audio/x-wav',
    'audio/flac',
  ];
  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

  constructor(private readonly cloudinaryService: CloudinaryService) { }

  async uploadFile(
    file: Express.Multer.File,
    chatId: string,
    messageId?: string,
  ): Promise<UploadResult> {
    if (file.size > this.MAX_FILE_SIZE) {
      throw new BadRequestException('File size exceeds limit (50MB)');
    }

    const isImage = this.ALLOWED_IMAGE_TYPES.includes(file.mimetype);
    const isVideo = file.mimetype?.startsWith('video/') || /\.(mp4|webm|ogg|mov|avi|mkv|flv|wmv)$/i.test(file.originalname);
    const isAudio = file.mimetype?.startsWith('audio/') || this.ALLOWED_AUDIO_TYPES.includes(file.mimetype) || /\.(mp3|wav|m4a|aac|ogg|webm)$/i.test(file.originalname);
    const fileName = this.sanitizeFileName(file.originalname);

    if (isImage) {
      // Upload images to Cloudinary (image resource type)
      const folder = `chat-images/${chatId}`;
      const result = await this.cloudinaryService.uploadFile(
        file.buffer,
        folder,
        'image',
      );

      return {
        type: 'image',
        storageProvider: StorageProvider.CLOUDINARY,
        url: (result as any).secure_url,
        thumbnailUrl: (result as any).secure_url.replace(
          '/upload/',
          '/upload/c_thumb,w_200,g_face/',
        ),
        mimeType: file.mimetype,
        fileName: fileName,
        fileSize: file.size,
        width: (result as any).width,
        height: (result as any).height,
      };
    } else if (isVideo || isAudio) {
      // Upload video/audio to Cloudinary as 'video' resource type (allows up to 100MB instead of 10MB limit for raw)
      const folder = `chat-media/${chatId}`;
      const result = await this.cloudinaryService.uploadFile(
        file.buffer,
        folder,
        'video',
        {
          use_filename: true,
          unique_filename: true,
          resource_type: 'video',
        },
      );

      return {
        type: 'file',
        storageProvider: StorageProvider.CLOUDINARY,
        url: (result as any).secure_url,
        mimeType: file.mimetype,
        fileName: fileName,
        fileSize: file.size,
      };
    } else {
      // Upload all other non-image files (PDFs, docs, zips, etc.) to Cloudinary as raw assets.
      const folder = `chat-files/${chatId}`;
      const result = await this.cloudinaryService.uploadFile(
        file.buffer,
        folder,
        'raw',
        {
          use_filename: true,
          unique_filename: true,
          resource_type: 'raw',
        },
      );
      return {
        type: 'file',
        storageProvider: StorageProvider.CLOUDINARY,
        url: (result as any).secure_url,
        mimeType: file.mimetype,
        fileName: fileName,
        fileSize: file.size,
      };
    }
  }

  async uploadAudio(
    file: Express.Multer.File,
    userId: string,
    folder: 'posts' | 'stories' = 'posts',
  ): Promise<UploadResult> {
    if (file.size > this.MAX_FILE_SIZE) {
      throw new BadRequestException('File size exceeds limit (50MB)');
    }

    if (!this.ALLOWED_AUDIO_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Invalid audio format');
    }

    const fileName = this.sanitizeFileName(file.originalname);
    const result = await this.cloudinaryService.uploadFile(
      file.buffer,
      `${folder}/audio/${userId}`,
      'video',
    );

    return {
      type: 'audio',
      storageProvider: StorageProvider.CLOUDINARY,
      url: result.secure_url,
      mimeType: file.mimetype,
      fileName: fileName,
      fileSize: file.size,
      duration: (result as any).duration,
    };
  }

  async uploadConversationImage(
    file: Express.Multer.File,
    folder: string = 'conversation-avatars',
    publicId?: string,
  ): Promise<UploadResult> {
    if (file.size > this.MAX_FILE_SIZE) {
      throw new BadRequestException('File size exceeds limit (50MB)');
    }

    if (!this.ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Invalid image format');
    }

    const fileName = this.sanitizeFileName(file.originalname);
    const options: any = {};
    if (publicId) {
      options.public_id = publicId;
      options.overwrite = true;
    }

    const result = await this.cloudinaryService.uploadFile(
      file.buffer,
      folder,
      'image',
      options,
    );

    return {
      type: 'image',
      storageProvider: StorageProvider.CLOUDINARY,
      url: result.secure_url,
      thumbnailUrl: result.secure_url.replace(
        '/upload/',
        '/upload/c_fill,w_256,h_256/',
      ),
      mimeType: file.mimetype,
      fileName,
      fileSize: file.size,
      width: result.width,
      height: result.height,
    };
  }

  private sanitizeFileName(fileName: string): string {
    // Remove path traversal characters and other malicious chars
    return fileName.replace(/[\\/:"*?<>|]/g, '_').substring(0, 100);
  }
}
