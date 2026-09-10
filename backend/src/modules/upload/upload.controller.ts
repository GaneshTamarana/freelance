import {
  Controller,
  Post,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { UploadService } from './upload.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('upload')
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('chat')
  async uploadChatFile(@Request() req: any) {
    try {
      if (!req.isMultipart || !req.isMultipart()) {
        console.warn('[UploadController] Request is not multipart');
        throw new BadRequestException('Request must be multipart/form-data');
      }

      let file: any = null;
      let chatId: string = '';
      let messageId: string = '';

      const parts = req.parts();
      for await (const part of parts) {
        console.log(
          '[UploadController] Processing part:',
          part.fieldname,
          part.type,
        );
        if (part.type === 'file') {
          console.log(
            '[UploadController] Detected file:',
            part.filename,
            part.mimetype,
          );
          const buffer = await part.toBuffer();

          file = {
            buffer: buffer,
            fieldname: part.fieldname,
            originalname: part.filename || 'unknown_file',
            encoding: part.encoding,
            mimetype: part.mimetype || 'application/octet-stream',
            size: buffer.length,
          };
        } else if (part.type === 'field') {
          if (part.fieldname === 'chatId') chatId = part.value as string;
          if (part.fieldname === 'messageId') messageId = part.value as string;
          console.log(
            '[UploadController] Field received:',
            part.fieldname,
            part.value,
          );
        }
      }

      if (!file) {
        console.error('[UploadController] Missing file part');
        throw new BadRequestException('No file provided');
      }
      if (!chatId) {
        console.error('[UploadController] Missing chatId field');
        throw new BadRequestException('chatId is required');
      }

      console.log('[UploadController] Calling uploadService.uploadFile...');
      const result = await this.uploadService.uploadFile(
        file,
        chatId,
        messageId,
      );
      console.log('[UploadController] Upload successful:', result.url);
      return result;
    } catch (e: any) {
      console.error('[UploadController] CRASH detected:', e);
      throw new BadRequestException('Upload Failed: ' + e.message);
    }
  }

  @Post('audio')
  async uploadAudio(@Request() req: any) {
    try {
      if (!req.isMultipart || !req.isMultipart()) {
        throw new BadRequestException('Request must be multipart/form-data');
      }

      let file: any = null;
      let folder: 'posts' | 'stories' = 'posts';
      const userId = req.user?.userId || req.user?.id || req.user?.sub || 'anonymous';

      const parts = req.parts();
      for await (const part of parts) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          file = {
            buffer: buffer,
            originalname: part.filename || 'audio.mp3',
            mimetype: part.mimetype || 'audio/mpeg',
            size: buffer.length,
          };
        } else if (part.type === 'field') {
          if (part.fieldname === 'folder') folder = part.value;
        }
      }

      if (!file) throw new BadRequestException('No audio file provided');

      return await this.uploadService.uploadAudio(file, userId, folder);
    } catch (e: any) {
      throw new BadRequestException('Audio Upload Failed: ' + e.message);
    }
  }

  @Post('conversation-image')
  async uploadConversationImage(@Request() req: any) {
    try {
      if (!req.isMultipart || !req.isMultipart()) {
        throw new BadRequestException('Request must be multipart/form-data');
      }

      let file: any = null;
      let folder = 'conversation-avatars';
      let publicId: string | undefined;
      const userId = req.user.userId || req.user.id;

      const parts = req.parts();
      for await (const part of parts) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          file = {
            buffer,
            originalname: part.filename || 'conversation-image.jpg',
            mimetype: part.mimetype || 'image/jpeg',
            size: buffer.length,
          };
        } else if (part.type === 'field' && part.fieldname === 'folder') {
          folder = String(part.value || folder);
        } else if (part.type === 'field' && part.fieldname === 'publicId') {
          publicId = String(part.value);
        }
      }

      if (!file) {
        throw new BadRequestException('No image provided');
      }

      return await this.uploadService.uploadConversationImage(
        file,
        `${folder}/${userId}`,
        publicId,
      );
    } catch (e: any) {
      throw new BadRequestException(
        'Conversation image upload failed: ' + e.message,
      );
    }
  }
}
