import { Injectable } from '@nestjs/common';
import {
  v2 as cloudinary,
  UploadApiResponse,
  UploadApiErrorResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import streamifier from 'streamifier';

@Injectable()
export class CloudinaryService {
  /**
   * Extracts Cloudinary metadata from a standard URL.
   */
  parseUrl(url: string) {
    if (!url || !url.includes('cloudinary.com')) return null;
    try {
      const parts = url.split('/');
      const cloud_name = parts[3];
      const storageTypes = ['upload', 'authenticated', 'private'];
      let typeIndex = -1;
      let storage_type = 'upload';

      for (const t of storageTypes) {
        const idx = parts.indexOf(t);
        if (idx !== -1) {
          typeIndex = idx;
          storage_type = t;
          break;
        }
      }

      if (typeIndex === -1) return null;
      const resource_type = parts[typeIndex - 1];

      let version = '';
      let publicIdIndex = typeIndex + 1;
      for (let i = typeIndex + 1; i < parts.length; i++) {
        if (parts[i].startsWith('v') && /^\d+$/.test(parts[i].substring(1))) {
          version = parts[i].substring(1);
          publicIdIndex = i + 1;
          break;
        }
      }

      if (publicIdIndex === -1) publicIdIndex = typeIndex + 1;

      const restParts = parts.slice(publicIdIndex);
      const fullPath = restParts.join('/');
      const dotIndex = fullPath.lastIndexOf('.');
      const format = dotIndex !== -1 ? fullPath.substring(dotIndex + 1) : '';
      const public_id =
        dotIndex !== -1 ? fullPath.substring(0, dotIndex) : fullPath;

      return {
        public_id,
        version,
        format,
        cloud_name,
        resource_type,
        storage_type,
      };
    } catch (e) {
      return null;
    }
  }

  /**
   * Uploads a file buffer to Cloudinary.
   */
  async uploadFile(
    file: Buffer,
    folder: string = 'uploads',
    resourceType: 'auto' | 'image' | 'video' | 'raw' = 'auto',
    options: any = {},
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const defaultOptions: any = {
      folder: folder,
      resource_type: resourceType,
      type: 'upload',
    };

    if (resourceType === 'video') {
      defaultOptions.eager_async = true;
      defaultOptions.transformation = [
        { quality: 'auto', fetch_format: 'auto' },
      ];
    }

    const finalOptions = { ...defaultOptions, ...options };

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        finalOptions,
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('No result'));
          resolve(result);
        },
      );
      streamifier.createReadStream(file).pipe(upload);
    });
  }

  async uploadPdf(
    file: Buffer,
    folder: string = 'pdfs',
    eager: any[] = [],
    eager_async: boolean = true,
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const options: any = {
      folder: folder,
      resource_type: 'image',
      format: 'pdf',
      eager:
        eager.length > 0
          ? eager
          : [
              {
                width: 1000,
                height: 1400,
                crop: 'fit',
                format: 'jpg',
                quality: 'auto:good',
              },
            ],
      eager_async: eager_async,
    };

    return this.uploadFile(file, folder, 'image', options);
  }

  async uploadPdfStream(
    fileStream: any,
    folder: string = 'pdfs',
    eager: any[] = [],
    eager_async: boolean = true,
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const options: any = {
      folder: folder,
      resource_type: 'image',
      format: 'pdf',
      eager:
        eager.length > 0
          ? eager
          : [
              {
                width: 1000,
                height: 1400,
                crop: 'fit',
                format: 'jpg',
                quality: 'auto:good',
              },
            ],
      eager_async: eager_async,
    };

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('No result'));
          resolve(result);
        },
      );
      fileStream.pipe(upload);
    });
  }

  /**
   * Uploads a file stream to Cloudinary.
   */
  async uploadStream(
    fileStream: any,
    folder: string = 'uploads',
    resourceType: 'auto' | 'image' | 'video' | 'raw' = 'auto',
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const options: any = {
      folder: folder,
      resource_type: resourceType,
      type: 'upload', // Ensure public delivery
      chunk_size: 6000000, // 6MB chunks
    };

    // Enable adaptive streaming (HLS/DASH) for videos
    if (resourceType === 'video') {
      // USE UNSIGNED ('upload') instead of 'authenticated' for reliable HLS streaming
      // Access control is enforced at API/routing level, not CDN level
      options.type = 'upload';
      options.eager_async = true;
      options.transformation = [{ quality: 'auto', fetch_format: 'auto' }];
    }

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) {
            console.error(
              'CloudinaryService: Stream upload callback error',
              error,
            );
            return reject(error);
          }
          if (!result) {
            console.error('CloudinaryService: Stream upload - no result');
            return reject(
              new Error('Cloudinary upload failed: No result returned'),
            );
          }

          resolve(result);
        },
      );

      fileStream.on('error', (err: any) => {
        console.error('CloudinaryService: Source stream error', err);
        reject(err);
      });

      fileStream.pipe(upload);
    });
  }

  async uploadImageStream(
    fileStream: any,
    folder: string = 'images',
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    return this.uploadStream(fileStream, folder, 'image');
  }

  async uploadImage(
    file: Buffer,
    folder: string = 'images',
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const options: any = {
      folder: folder,
      resource_type: 'image',
      type: 'upload',
    };

    if (folder === 'avatars') {
      options.transformation = [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
        { quality: 'auto:good' },
        { fetch_format: 'auto' },
      ];
    }

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('No result'));
          resolve(result);
        },
      );
      streamifier.createReadStream(file).pipe(upload);
    });
  }

  async uploadVideo(
    file: Buffer,
    folder: string = 'videos',
  ): Promise<UploadApiResponse | UploadApiErrorResponse> {
    const options: any = {
      folder: folder,
      resource_type: 'video',
      type: 'upload', // Unsigned storage for reliable HLS
      eager_async: true,
    };

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error('No result'));
          resolve(result);
        },
      );
      streamifier.createReadStream(file).pipe(upload);
    });
  }

  /**
   * Generates an unsigned URL with visible watermark for content protection.
   * Access control is enforced at the API/routing level.
   * Watermark includes user email/ID to discourage unauthorized sharing.
   */
  async getSignedUrl(
    publicId: string,
    resourceType: 'video' | 'image' | 'raw' = 'video',
    format: string = 'm3u8',
    watermarkText?: string,
    storageType: string = 'upload',
    forceSign: boolean = false,
    extraTransformations?: any[],
    version?: string,
  ): Promise<string> {
    // VALIDATION: Ensure publicId is NOT a full URL
    if (publicId.startsWith('http') || publicId.includes('cloudinary.com')) {
      console.error(
        '[CloudinaryService] CRITICAL: getSignedUrl received a full URL instead of publicId:',
        publicId,
      );
      throw new Error('getSignedUrl requires a clean publicId, not a full URL');
    }

    // Determine if signing is needed based on storage type or forceSign
    const shouldSign =
      forceSign || storageType === 'authenticated' || storageType === 'private';

    const options: any = {
      resource_type: resourceType,
      type: storageType,
      format: format,
      secure: true,
      sign_url: shouldSign,
      version: version, // Include version if provided
    };

    if (shouldSign) {
      options.expires_at = Math.floor(Date.now() / 1000) + 3600;
    }

    // Add visible watermark for content protection (user email/ID)
    const transformations = extraTransformations
      ? [...extraTransformations]
      : [];

    if (watermarkText) {
      transformations.push({
        overlay: {
          font_family: 'Arial',
          font_size: 20,
          font_weight: 'bold',
          text: watermarkText,
        },
        color: 'rgba(255,255,255,0.4)',
        gravity: 'south_east',
        x: 10,
        y: 10,
      });
    }

    if (transformations.length > 0) {
      options.transformation = transformations;
    }

    const url = cloudinary.url(publicId, options);

    return url;
  }

  async deleteFile(
    publicId: string,
    resourceType: string = 'image',
  ): Promise<any> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.destroy(
        publicId,
        { resource_type: resourceType },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        },
      );
    });
  }

  /**
   * Generates a signature for client-side signed uploads.
   * This avoids sending large video files through the backend server.
   */
  getUploadSignature(params: any): {
    signature: string;
    timestamp: number;
    apiKey: string;
    cloudName: string;
  } {
    const timestamp = Math.round(new Date().getTime() / 1000);

    // Ensure timestamp is included in the signature calculation
    const signatureParams = {
      ...params,
      timestamp: timestamp,
    };

    const signature = cloudinary.utils.api_sign_request(
      signatureParams,
      process.env.CLOUDINARY_API_SECRET!,
    );

    return {
      signature,
      timestamp,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    };
  }
}
