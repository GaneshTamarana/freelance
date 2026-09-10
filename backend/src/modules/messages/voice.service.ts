import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Message, MessageType } from './schemas/message.schema.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';

@Injectable()
export class VoiceMessageService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<Message>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async saveVoiceMessage(
    fileBuffer: Buffer,
    chatId: string,
    senderId: string,
    duration: number,
    waveform?: number[],
  ): Promise<Message> {
    try {
      console.log(
        `[VoiceMessageService] Saving voice message for chat: ${chatId}, user: ${senderId}`,
      );

      // Cloudinary configuration for audio (using 'video' resource_type)
      const uploadResult = await this.cloudinaryService.uploadFile(
        fileBuffer,
        'voice_messages',
        'video',
      );

      if (!uploadResult || !uploadResult.secure_url) {
        console.error(
          '[VoiceMessageService] Cloudinary upload failed: No result',
        );
        throw new InternalServerErrorException(
          'Failed to upload voice message to Cloudinary',
        );
      }

      console.log(
        `[VoiceMessageService] Uploaded to Cloudinary: ${uploadResult.secure_url}`,
      );

      const message = new this.messageModel({
        conversationId: new Types.ObjectId(chatId),
        senderId: new Types.ObjectId(senderId),
        type: MessageType.VOICE,
        audioUrl: uploadResult.secure_url,
        duration: duration,
        waveform: waveform,
        content: 'Voice message',
      });

      const savedMessage = await message.save();
      console.log(
        `[VoiceMessageService] Message saved to DB: ${savedMessage._id}`,
      );
      return savedMessage;
    } catch (error) {
      console.error('[VoiceMessageService] Internal error:', error);
      if (error instanceof InternalServerErrorException) throw error;
      throw new InternalServerErrorException(
        error.message || 'Error processing voice message',
      );
    }
  }
}
