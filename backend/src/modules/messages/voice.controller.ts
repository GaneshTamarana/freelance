import {
  Controller,
  Post,
  UseGuards,
  Req,
  OnModuleInit,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { VoiceMessageService } from './voice.service.js';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard.js';
import { ModuleRef } from '@nestjs/core';
import { MessagingGateway } from '../socket/messaging.gateway.js';

@Controller('messages/voice')
@UseGuards(JwtAuthGuard)
export class VoiceMessageController implements OnModuleInit {
  private messagingGateway: MessagingGateway;

  constructor(
    private readonly voiceMessageService: VoiceMessageService,
    private moduleRef: ModuleRef,
  ) {}

  onModuleInit() {
    this.messagingGateway = this.moduleRef.get(MessagingGateway, {
      strict: false,
    });
  }

  @Post()
  async uploadVoice(@Req() req: any) {
    try {
      console.log('[VoiceMessageController] Starting voice upload');

      // req.file() gets the first file part
      const data = await req.file();
      if (!data) {
        console.error('[VoiceMessageController] No file part found');
        throw new BadRequestException('No voice file uploaded');
      }

      // Check allowed MIME types before allocating buffer
      const allowedMimes = [
        'audio/mpeg',
        'audio/wav',
        'audio/mp3',
        'audio/ogg',
        'audio/webm',
        'audio/x-m4a',
        'audio/mp4',
        'video/webm',
      ];
      if (!allowedMimes.includes(data.mimetype)) {
        throw new BadRequestException(
          `Unsupported file type: ${data.mimetype}`,
        );
      }
      
      const fileBuffer = await data.toBuffer();
      if (fileBuffer.length > 10 * 1024 * 1024) {
        // 10MB limit
        throw new BadRequestException('Voice message exceeds 10MB limit');
      }

      // Extract metadata from query OR multipart fields
      const chatId = req.query?.chatId || data.fields?.chatId?.value;
      const duration = req.query?.duration || data.fields?.duration?.value;
      const waveformRaw = req.query?.waveform || data.fields?.waveform?.value;

      let waveform: number[] | undefined;
      if (waveformRaw) {
        try {
          waveform = JSON.parse(waveformRaw as string);
        } catch (e) {}
      }

      console.log('[VoiceMessageController] Metadata:', {
        chatId,
        duration,
        hasWaveform: !!waveform,
        filename: data.filename,
      });

      if (!chatId) {
        throw new InternalServerErrorException('chatId is missing');
      }

      // req.user is populated by JwtAuthGuard
      const senderId = req.user?.userId || req.user?._id;

      if (!senderId) {
        throw new InternalServerErrorException('Sender identification failed');
      }

      // Pass the fully buffered file to the service
      const voiceMsg = await this.voiceMessageService.saveVoiceMessage(
        fileBuffer,
        chatId,
        senderId,
        parseFloat(duration as string) || 0,
        waveform,
      );

      const messageObj = (voiceMsg as any).toObject
        ? (voiceMsg as any).toObject()
        : voiceMsg;

      // Broadcast via Socket.IO
      if (this.messagingGateway) {
        this.messagingGateway.broadcastMessage(messageObj);
      }

      return messageObj;
    } catch (error) {
      console.error('[VoiceMessageController] FATAL ERROR:', error);
      throw new InternalServerErrorException(
        error.message || 'Failed to process voice upload',
      );
    }
  }
}
