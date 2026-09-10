import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  SYSTEM = 'system',
  STORY_REPLY = 'story_reply',
  MEETING_INVITE = 'meeting_invite',
  VOICE = 'voice',
  DOODLE = 'doodle',
  POST_SHARE = 'post_share',
  COURSE_SHARE = 'course_share',
  JOB_SHARE = 'job_share',
  GIG_SHARE = 'gig_share',
  STORY_SHARE = 'story_share',
  SNIPPET_SHARE = 'snippet_share',
  CALL_LOG = 'call_log',
}

@Schema({ _id: false })
export class MessageReaction {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  emoji: string;
}

export const MessageReactionSchema =
  SchemaFactory.createForClass(MessageReaction);

@Schema({ _id: false })
export class MessageReadReceipt {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ default: Date.now })
  readAt: Date;
}

export const MessageReadReceiptSchema =
  SchemaFactory.createForClass(MessageReadReceipt);

@Schema({ _id: false })
export class MessageAttachment {
  @Prop({ required: true })
  type: 'image' | 'file' | 'video' | 'audio';

  @Prop({ required: true })
  storageProvider: 'cloudinary' | 'firebase';

  @Prop({ required: true })
  url: string;

  @Prop()
  thumbnailUrl?: string;

  @Prop()
  mimeType: string;

  @Prop()
  fileName: string;

  @Prop()
  fileSize: number;

  @Prop({ type: Number })
  width?: number;

  @Prop({ type: Number })
  height?: number;

  @Prop({ type: Number })
  duration?: number;
}

export const MessageAttachmentSchema =
  SchemaFactory.createForClass(MessageAttachment);

@Schema({ timestamps: true })
export class Message extends Document {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true,
  })
  conversationId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  senderId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Message', default: null })
  replyTo?: Types.ObjectId;

  @Prop({ type: String, enum: MessageType, default: MessageType.TEXT })
  type: MessageType;

  @Prop({ type: String })
  content?: string;

  @Prop({ type: Boolean, default: false })
  isEncrypted: boolean;

  @Prop({ type: String })
  initializationVector?: string; // Base64

  @Prop({ type: String })
  encryptionKeyId?: string; // To identify which pre-key was used

  @Prop({ type: Boolean, default: false })
  isForwarded: boolean;

  @Prop({ type: Boolean, default: false })
  isEdited: boolean;

  @Prop({ type: [MessageAttachmentSchema], default: [] })
  attachments: MessageAttachment[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Gig', default: null })
  gigId?: Types.ObjectId;

  @Prop({ type: String })
  storyThumbnail?: string;
  @Prop({ type: String })
  audioUrl?: string;

  @Prop({ type: Number })
  duration?: number;

  @Prop({ type: [Number], default: undefined })
  waveform?: number[];

  @Prop({ type: String })
  doodleUrl?: string;

  @Prop({ type: Number })
  canvasWidth?: number;

  @Prop({ type: Number })
  canvasHeight?: number;

  @Prop({ type: Number })
  doodleScrollOffset?: number;

  @Prop({ type: [MongooseSchema.Types.Mixed], default: undefined })
  strokes?: any[];

  @Prop({ type: [MessageReactionSchema], default: [] })
  reactions: MessageReaction[];

  @Prop({ type: [MessageReadReceiptSchema], default: [] })
  readBy: MessageReadReceipt[];

  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'User', default: [] })
  starredBy: Types.ObjectId[];

  @Prop({ type: [MongooseSchema.Types.ObjectId], ref: 'User', default: [] })
  deletedFor: Types.ObjectId[];

  @Prop({ type: Date, index: { expires: 0 }, default: null })
  expiresAt?: Date;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'FreelanceOrder',
    default: null,
  })
  orderId?: Types.ObjectId;

  @Prop({ type: String, default: null })
  milestoneId?: string;

  @Prop({
    type: String,
    enum: ['client', 'freelancer', 'system'],
    default: null,
  })
  role?: string;

  @Prop({ type: String, enum: ['video', 'voice'], default: null })
  callType?: 'video' | 'voice';

  @Prop({ type: String, enum: ['completed', 'missed', 'declined', 'rejected'], default: null })
  callStatus?: 'completed' | 'missed' | 'declined' | 'rejected';
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Indexes
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, 'readBy.userId': 1 });
MessageSchema.index({ 'readBy.userId': 1 });
