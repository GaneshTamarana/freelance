import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';

export enum ConversationType {
  DIRECT = 'direct',
  GROUP = 'group',
  COMMUNITY_GROUP = 'community_group',
  ANNOUNCEMENT = 'announcement',
  GENERAL_CHAT = 'general_chat',
  SERVICE_INQUIRY = 'service_inquiry',
  DIRECT_HIRE = 'direct_hire',
  WORKROOM_CHAT = 'workroom_chat',
}

export enum ConversationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

/** Tracks the lifecycle of a freelance-order-linked conversation. */
export enum FreelanceConversationStatus {
  ACTIVE = 'active',
  HIRED = 'hired',
  MOVED_TO_WORKROOM = 'moved_to_workroom',
  ARCHIVED = 'archived',
}

export enum MemberRole {
  ADMIN = 'admin',
  MEMBER = 'member',
}

/**
 * Identifies which product module this conversation belongs to.
 * Used to isolate main-web (student/teacher) chats from freelance chats.
 * - 'main'      — DMs, Groups, Community chats (used by apps/main-web)
 * - 'freelance' — Inquiries, Direct Hires, Workrooms (used by apps/freelance-web)
 */
export enum ModuleScope {
  MAIN = 'main',
  FREELANCE = 'freelance',
}

@Schema({ _id: false })
export class ConversationMember {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: MemberRole, default: MemberRole.MEMBER })
  role: MemberRole;

  @Prop({ default: Date.now })
  joinedAt: Date;

  @Prop({ type: Number, default: 0 })
  unreadCount: number;

  @Prop({ type: Date, default: null })
  mutedUntil?: Date;

  @Prop({ type: Boolean, default: false })
  isPinned: boolean;

  @Prop({ type: Boolean, default: false })
  isArchived: boolean;

  @Prop({ type: Date, default: null })
  clearedAt?: Date;
}

export const ConversationMemberSchema =
  SchemaFactory.createForClass(ConversationMember);

@Schema({
  timestamps: true,
  toJSON: { getters: true },
  toObject: { getters: true },
})
export class Conversation extends Document {
  @Prop({ type: String, enum: ConversationType, required: true })
  type: ConversationType;

  @Prop({
    type: String,
    enum: ConversationStatus,
    default: ConversationStatus.ACCEPTED,
  })
  status: ConversationStatus;

  @Prop({ type: String })
  name?: string; // For group chats

  @Prop({ type: String })
  avatar?: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: String })
  subject?: string;

  @Prop({ type: [ConversationMemberSchema], default: [] })
  participants: ConversationMember[];

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'User' }],
    default: [],
  })
  pendingParticipants?: Types.ObjectId[];

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Message' })
  lastMessage?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Community',
    default: null,
  })
  communityId?: Types.ObjectId;

  @Prop({
    type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Message' }],
    default: [],
  })
  pinnedMessages: Types.ObjectId[];

  @Prop({ type: Date, index: true })
  lastMessageAt?: Date;

  /**
   * For WORKROOM_CHAT conversations: links this conversation to the
   * FreelanceOrder that created it. For all other types, this is undefined.
   */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'FreelanceOrder', default: null })
  freelanceOrderId?: Types.ObjectId;

  /**
   * Lifecycle status for freelance-linked conversations.
   * Separate from `status` (PENDING/ACCEPTED/REJECTED) which is used for DM invite flow.
   * - 'moved_to_workroom' — set on the new WORKROOM_CHAT when an order activates
   * - 'archived'          — set on the old GENERAL_CHAT when an order activates (read-only)
   * Undefined on all non-freelance conversation types.
   */
  @Prop({
    type: String,
    enum: Object.values(FreelanceConversationStatus),
    default: null,
  })
  freelanceStatus?: FreelanceConversationStatus;

  /**
   * Which product module owns this conversation.
   * Auto-assigned by ConversationsService.create() based on ConversationType.
   * Existing documents without this field are classified at query time via
   * $or fallback in getForUser() based on their ConversationType.
   */
  @Prop({ type: String, enum: ModuleScope, default: ModuleScope.MAIN, index: true })
  moduleScope: ModuleScope;

  /**
   * Role scoping for freelance conversations: identifies which participant is the
   * client (buyer) and which is the seller (freelancer).
   */
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
  clientUserId?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
  sellerUserId?: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isMeetingGroup?: boolean;

  @Prop({
    type: {
      disappearingMessages: {
        enabled: { type: Boolean, default: false },
        duration: { type: Number, default: 0 }, // in seconds
      },
      groupPermissions: {
        editSettings: { type: Boolean, default: true },
        sendMessages: { type: Boolean, default: true },
        addMembers: { type: Boolean, default: true },
        approveMembers: { type: Boolean, default: false },
      },
    },

    default: {
      disappearingMessages: { enabled: false, duration: 0 },
      groupPermissions: {
        editSettings: true,
        sendMessages: true,
        addMembers: true,
        approveMembers: false,
      },
    },
  })
  settings: {
    disappearingMessages: {
      enabled: boolean;
      duration: number;
    };
    groupPermissions?: {
      editSettings: boolean;
      sendMessages: boolean;
      addMembers: boolean;
      approveMembers: boolean;
    };
  };

  @Prop()
  createdAt?: Date;

  @Prop()
  updatedAt?: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);

// Indexes
ConversationSchema.index({ 'participants.userId': 1 });
ConversationSchema.index({ 'participants.userId': 1, lastMessageAt: -1 });
ConversationSchema.index({ 'participants.userId': 1, createdAt: -1 });
ConversationSchema.index({ 'participants.userId': 1, moduleScope: 1, lastMessageAt: -1 });
