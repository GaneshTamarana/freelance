import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  IsBoolean,
  IsNumber,
  ValidateNested,
} from 'class-validator';
import { MessageType } from '../schemas/message.schema.js';

export class MessageAttachmentDto {
  @IsEnum(['image', 'file', 'video', 'audio'])
  type: 'image' | 'file' | 'video' | 'audio';

  @IsEnum(['cloudinary', 'firebase'])
  storageProvider: 'cloudinary' | 'firebase';

  @IsString()
  url: string;

  @IsString()
  @IsOptional()
  thumbnailUrl?: string;

  @IsString()
  @IsOptional()
  mimeType?: string;

  @IsString()
  @IsOptional()
  fileName?: string;

  @IsNumber()
  @IsOptional()
  fileSize?: number;

  @IsNumber()
  @IsOptional()
  width?: number;

  @IsNumber()
  @IsOptional()
  height?: number;

  @IsNumber()
  @IsOptional()
  duration?: number;
}

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsEnum(MessageType)
  @IsOptional()
  type: MessageType = MessageType.TEXT;

  @IsString()
  @IsOptional()
  content?: string;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => MessageAttachmentDto)
  attachments?: MessageAttachmentDto[];

  @IsBoolean()
  @IsOptional()
  isForwarded?: boolean;

  @IsString()
  @IsOptional()
  replyTo?: string;

  @IsString()
  @IsOptional()
  storyId?: string;

  @IsString()
  @IsOptional()
  storyThumbnail?: string;

  @IsString()
  @IsOptional()
  meetingId?: string;

  @IsBoolean()
  @IsOptional()
  isEncrypted?: boolean;

  /**
   * Human-readable plaintext preview sent alongside encrypted messages.
   * The backend does NOT store this — it is only used for FCM push notification
   * body so recipients see the real message text instead of 'Sent an encrypted message'.
   * The content field will contain the ciphertext; this field is the cleartext preview.
   */
  @IsString()
  @IsOptional()
  plaintext?: string;

  @IsString()
  @IsOptional()
  initializationVector?: string;

  @IsString()
  @IsOptional()
  encryptionKeyId?: string;

  @IsString()
  @IsOptional()
  orderId?: string;

  @IsString()
  @IsOptional()
  postId?: string;

  @IsString()
  @IsOptional()
  courseId?: string;

  @IsString()
  @IsOptional()
  jobId?: string;

  @IsString()
  @IsOptional()
  gigId?: string;

  @IsString()
  @IsOptional()
  snippetId?: string;

  @IsString()
  @IsOptional()
  milestoneId?: string;

  @IsString()
  @IsOptional()
  role?: string;

  @IsString()
  @IsOptional()
  doodleUrl?: string;

  @IsNotEmpty()
  @IsOptional()
  canvasWidth?: number;

  @IsNotEmpty()
  @IsOptional()
  canvasHeight?: number;

  @IsNumber()
  @IsOptional()
  doodleScrollOffset?: number;

  @IsArray()
  @IsOptional()
  strokes?: any[];

  @IsString()
  @IsOptional()
  callType?: 'video' | 'voice';

  @IsString()
  @IsOptional()
  callStatus?: 'completed' | 'missed' | 'declined' | 'rejected';

  @IsNumber()
  @IsOptional()
  duration?: number;
}
