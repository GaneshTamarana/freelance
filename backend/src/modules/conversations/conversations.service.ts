import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { ModuleRef } from '@nestjs/core';
import {
  Conversation,
  ConversationType,
  ConversationStatus,
  FreelanceConversationStatus,
  MemberRole,
  ModuleScope,
} from './schemas/conversation.schema.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { MessagesService } from '../messages/messages.service.js';
import { MessagingGateway } from '../socket/messaging.gateway.js';
import { ActivityService } from '../activity/activity.service.js';

@Injectable()
export class ConversationsService implements OnModuleInit {
  private readonly logger = new Logger(ConversationsService.name);
  private messagesService: MessagesService;
  private messagingGateway: MessagingGateway;
  private activityService: ActivityService;

  constructor(
    @InjectModel(Conversation.name)
    private conversationModel: Model<Conversation>,
    private moduleRef: ModuleRef,
  ) { }

  onModuleInit() {
    this.messagesService = this.moduleRef.get(MessagesService, {
      strict: false,
    });
    this.messagingGateway = this.moduleRef.get(MessagingGateway, {
      strict: false,
    });
    this.activityService = this.moduleRef.get(ActivityService, {
      strict: false,
    });
  }

  private isDirectLike(type: ConversationType): boolean {
    // WORKROOM_CHAT is intentionally excluded: each FreelanceOrder creates a
    // brand-new WORKROOM_CHAT (never reused across repeat hires with the same pair).
    return [
      ConversationType.DIRECT,
      ConversationType.GENERAL_CHAT,
      ConversationType.SERVICE_INQUIRY,
      ConversationType.DIRECT_HIRE,
    ].includes(type);
  }

  async create(
    createConversationDto: CreateConversationDto,
    creatorId: string,
  ): Promise<Conversation> {
    const { type, participantIds, name, avatar, description, communityId, subject, moduleScope: dtoModuleScope, isMeetingGroup } =
      createConversationDto;

    // Auto-assign moduleScope based on ConversationType.
    // This covers all creation paths — REST endpoint AND internal service calls
    // (e.g. from freelance-orders.service.ts which bypasses the DTO path).
    const FREELANCE_TYPES: ConversationType[] = [
      ConversationType.WORKROOM_CHAT,
      ConversationType.SERVICE_INQUIRY,
      ConversationType.DIRECT_HIRE,
      ConversationType.GENERAL_CHAT,
    ];
    const moduleScope = dtoModuleScope ?? (
      FREELANCE_TYPES.includes(type) ? ModuleScope.FREELANCE : ModuleScope.MAIN
    );

    const resolvedParticipantIds = await Promise.all(
      (participantIds || []).map(async (id) => {
        if (Types.ObjectId.isValid(id)) {
          return id;
        }
        try {
          const userModel = this.conversationModel.db.model('User');
          const user = (await userModel.findOne({ username: id }).select('_id').lean()) as any;
          if (user) {
            return (user._id as Types.ObjectId).toString();
          }
        } catch (e) {
          this.logger.warn(`Failed to resolve username ${id} to ObjectId: ${e.message}`);
        }
        return id;
      })
    );

    if (this.isDirectLike(type)) {
      const uniqueIds = Array.from(
        new Set(
          [creatorId, ...resolvedParticipantIds]
            .map((id) => id?.toString())
            .filter((id) => id && Types.ObjectId.isValid(id)),
        ),
      );

      if (uniqueIds.length === 1 || uniqueIds.length === 2) {
        let existingQuery: any;
        if (uniqueIds.length === 1) {
          existingQuery = {
            type,
            $expr: { $eq: [{ $size: '$participants' }, 1] },
            'participants.userId': new Types.ObjectId(uniqueIds[0]),
          };
        } else {
          existingQuery = {
            type,
            $expr: { $eq: [{ $size: '$participants' }, 2] },
            'participants.userId': {
              $all: [
                new Types.ObjectId(uniqueIds[0]),
                new Types.ObjectId(uniqueIds[1]),
              ],
            },
          };
        }

        const existing = await this.conversationModel
          .findOne(existingQuery)
          .populate(
            'participants.userId',
            'firstName lastName username avatar email',
          )
          .populate('lastMessage')
          .populate('communityId', 'name avatar')
          .exec();
        if (existing) {
          // If existing freelance conversation doesn't have role markers, update them if known
          if (moduleScope === ModuleScope.FREELANCE && !(existing as any).clientUserId && !(existing as any).sellerUserId) {
            const updates: any = {};
            if (createConversationDto.clientUserId && Types.ObjectId.isValid(createConversationDto.clientUserId)) {
              updates.clientUserId = new Types.ObjectId(createConversationDto.clientUserId);
            }
            if (createConversationDto.sellerUserId && Types.ObjectId.isValid(createConversationDto.sellerUserId)) {
              updates.sellerUserId = new Types.ObjectId(createConversationDto.sellerUserId);
            }
            if (Object.keys(updates).length > 0) {
              await this.conversationModel.updateOne({ _id: existing._id }, { $set: updates });
            }
          }
          return existing;
        }
      } else {
        throw new BadRequestException('Direct-like chat must have exactly 1 or 2 unique participants');
      }
    }

    const participantMap = new Map<string, MemberRole>();
    const normCreatorId = creatorId.toString();

    (resolvedParticipantIds || []).forEach((id) => {
      if (id) {
        const normId = id.toString();
        if (normId !== normCreatorId) {
          participantMap.set(normId, MemberRole.MEMBER);
        }
      }
    });
    // Creator is always added as admin
    participantMap.set(normCreatorId, MemberRole.ADMIN);

    const participants = Array.from(participantMap.entries()).map(
      ([id, role]) => ({
        userId: new Types.ObjectId(id),
        role: role as MemberRole,
      }),
    );

    let clientUserId = createConversationDto.clientUserId && Types.ObjectId.isValid(createConversationDto.clientUserId)
      ? new Types.ObjectId(createConversationDto.clientUserId)
      : undefined;
    let sellerUserId = createConversationDto.sellerUserId && Types.ObjectId.isValid(createConversationDto.sellerUserId)
      ? new Types.ObjectId(createConversationDto.sellerUserId)
      : undefined;

    if (!clientUserId && !sellerUserId && moduleScope === ModuleScope.FREELANCE) {
      const otherId = (resolvedParticipantIds || []).find((id) => id?.toString() !== normCreatorId);
      if (createConversationDto.role === 'seller') {
        sellerUserId = new Types.ObjectId(normCreatorId);
        if (otherId) clientUserId = new Types.ObjectId(otherId);
      } else {
        clientUserId = new Types.ObjectId(normCreatorId);
        if (otherId) sellerUserId = new Types.ObjectId(otherId);
      }
    }

    const newConversation = new this.conversationModel({
      type,
      name,
      avatar,
      description,
      subject,
      participants,
      moduleScope,
      clientUserId,
      sellerUserId,
      isMeetingGroup: isMeetingGroup || false,
      createdBy: new Types.ObjectId(creatorId),
      communityId: communityId ? new Types.ObjectId(communityId) : undefined,
      settings: createConversationDto.settings,
      status:
        this.isDirectLike(type) && participantIds[0] !== creatorId
          ? ConversationStatus.PENDING
          : ConversationStatus.ACCEPTED,
    });

    const saved = await newConversation.save();

    const populated = await this.conversationModel
      .findById(saved._id)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && populated) {
      const populatedObj = (populated as any).toObject
        ? (populated as any).toObject()
        : populated;

      // Notify all participants except the creator (who handles it via HTTP response)
      populated.participants.forEach((p) => {
        const pId = p.userId?._id?.toString() || p.userId?.toString();
        if (pId && pId !== creatorId) {
          this.messagingGateway.server
            .to(`user_${pId}`)
            .emit('conversation:joined', populatedObj);
        }
      });
    }

    return populated as any;
  }

  async getForUser(
    userId: string,
    page: number = 1,
    limit: number = 20,
    filter: 'all' | 'groups' | 'unread' | 'favorites' = 'all',
    type?: string,
    scope?: 'main' | 'freelance' | 'all',
    role?: 'client' | 'seller',
  ): Promise<{
    conversations: Conversation[];
    total: number;
    hasMore: boolean;
  }> {
    const skip = (page - 1) * limit;

    if (!userId || !Types.ObjectId.isValid(userId)) {
      console.warn(
        `[ConversationsService] getForUser called with invalid userId: ${userId}`,
      );
      return { conversations: [], total: 0, hasMore: false };
    }

    // Base query: User must be a participant
    const query: any = {
      'participants.userId': new Types.ObjectId(userId),
    };

    // ─── Module scope filtering ──────────────────────────────────────────────
    // Isolates main-web conversations from freelance-web conversations.
    // Uses $or to handle backward compat: existing docs without moduleScope
    // are classified by their ConversationType.
    if (scope === 'main') {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { moduleScope: ModuleScope.MAIN },
            {
              moduleScope: { $exists: false },
              type: {
                $in: [
                  ConversationType.DIRECT,
                  ConversationType.GROUP,
                  ConversationType.COMMUNITY_GROUP,
                  ConversationType.ANNOUNCEMENT,
                ],
              },
            },
          ],
        },
      ];
    } else if (scope === 'freelance') {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { moduleScope: ModuleScope.FREELANCE },
            {
              moduleScope: { $exists: false },
              type: {
                $in: [
                  ConversationType.WORKROOM_CHAT,
                  ConversationType.SERVICE_INQUIRY,
                  ConversationType.DIRECT_HIRE,
                  ConversationType.GENERAL_CHAT,
                ],
              },
            },
          ],
        },
      ];
    }
    // scope === 'all' or undefined: no scope filter applied (existing behavior)
    // ─────────────────────────────────────────────────────────────────────────

    if (type) {
      query.type = type;
    } else {
      query.type = {
        $nin: [ConversationType.COMMUNITY_GROUP, ConversationType.ANNOUNCEMENT],
      };
    }

    // Apply specific filter conditions to the participant subdocument
    if (filter === 'groups') {
      query.type = ConversationType.GROUP;
    } else if (filter === 'unread') {
      query.participants = {
        $elemMatch: {
          userId: new Types.ObjectId(userId),
          unreadCount: { $gt: 0 },
        },
      };
    } else if (filter === 'favorites') {
      query.participants = {
        $elemMatch: {
          userId: new Types.ObjectId(userId),
          isPinned: true,
        },
      };
    }

    // ─── Role scoping for freelance conversations (client vs seller) ──────────
    if (
      role &&
      (scope === 'freelance' ||
        type === ConversationType.WORKROOM_CHAT ||
        type === ConversationType.GENERAL_CHAT)
    ) {
      const userObjId = new Types.ObjectId(userId);
      const freelanceOrderModel = this.conversationModel.db.model('FreelanceOrder');

      if (type === ConversationType.WORKROOM_CHAT) {
        // Workroom chats: filter strictly by the FreelanceOrder's clientId or freelancerId
        const orderQuery =
          role === 'client' ? { clientId: userObjId } : { freelancerId: userObjId };
        const matchedOrderIds = await freelanceOrderModel.find(orderQuery).distinct('_id');
        query.freelanceOrderId = { $in: matchedOrderIds };
      } else if (type === ConversationType.GENERAL_CHAT) {
        // General chats:
        // 1. Check explicit clientUserId / sellerUserId markers on Conversation
        // 2. Fall back to checking FreelanceOrder relationships between participants
        // 3. Fall back to creator role
        const clientOrders = await freelanceOrderModel
          .find({ clientId: userObjId })
          .distinct('freelancerId');
        const sellerOrders = await freelanceOrderModel
          .find({ freelancerId: userObjId })
          .distinct('clientId');
        const clientPartnerIds = (clientOrders || []).map(
          (id: any) => new Types.ObjectId(id.toString()),
        );
        const sellerPartnerIds = (sellerOrders || []).map(
          (id: any) => new Types.ObjectId(id.toString()),
        );

        if (role === 'client') {
          query.$and = [
            ...(query.$and || []),
            {
              $or: [
                { clientUserId: userObjId },
                {
                  clientUserId: { $exists: false },
                  sellerUserId: { $ne: userObjId },
                  $or: [
                    { 'participants.userId': { $in: clientPartnerIds } },
                    {
                      $and: [
                        { 'participants.userId': { $nin: sellerPartnerIds } },
                        { createdBy: userObjId },
                      ],
                    },
                  ],
                },
              ],
            },
          ];
        } else if (role === 'seller') {
          query.$and = [
            ...(query.$and || []),
            {
              $or: [
                { sellerUserId: userObjId },
                {
                  sellerUserId: { $exists: false },
                  clientUserId: { $ne: userObjId },
                  $or: [
                    { 'participants.userId': { $in: sellerPartnerIds } },
                    {
                      $and: [
                        { 'participants.userId': { $nin: clientPartnerIds } },
                        { createdBy: { $ne: userObjId } },
                      ],
                    },
                  ],
                },
              ],
            },
          ];
        }
      }
    }

    console.log(
      `[ConversationsService] Fetching for user ${userId} with filter: ${filter}, scope: ${scope ?? 'unscoped'}, role: ${role ?? 'all'}`,
    );

    // Find count for pagination
    const total = await this.conversationModel.countDocuments(query);

    // Fetch conversations
    const conversations = await this.conversationModel
      .find(query)
      .populate('lastMessage')
      .populate(
        'participants.userId',
        'firstName lastName username avatar email employerData roles role',
      )
      .populate('communityId', 'name avatar')
      .populate({
        path: 'freelanceOrderId',
        select: 'title status totalAmount currency orderDisplayId milestones gigId clientId freelancerId',
        populate: [
          { path: 'clientId', select: 'firstName lastName username avatar email employerData' },
        ],
      })
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    // Collect all participant userIds to batch-load company names/logos from ClientProfile + SellerProfile
    const participantUserIds: Types.ObjectId[] = [];
    for (const c of conversations) {
      for (const p of c.participants || []) {
        const rawUid = (p.userId as any)?._id || p.userId;
        if (rawUid && Types.ObjectId.isValid(rawUid.toString())) {
          participantUserIds.push(new Types.ObjectId(rawUid.toString()));
        }
      }
    }

    const clientProfileMap = new Map<string, any>();
    const sellerProfileMap = new Map<string, any>();
    if (participantUserIds.length > 0) {
      try {
        const clientProfileModel = this.conversationModel.db.model('ClientProfile');
        const clientProfiles = await clientProfileModel
          .find({ userId: { $in: participantUserIds } })
          .select('userId companyName companyLogo location')
          .lean()
          .exec();
        for (const cp of (clientProfiles as any[] || [])) {
          if (cp.userId) {
            clientProfileMap.set(cp.userId.toString(), cp);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Failed to batch load client profiles for conversations: ${err?.message}`);
      }
      try {
        const sellerProfileModel = this.conversationModel.db.model('SellerProfile');
        const sellerProfiles = await sellerProfileModel
          .find({ userId: { $in: participantUserIds } })
          .select('userId avatar professionalTitle')
          .lean()
          .exec();
        for (const sp of (sellerProfiles as any[] || [])) {
          if (sp.userId) {
            sellerProfileMap.set(sp.userId.toString(), sp);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Failed to batch load seller profiles for conversations: ${err?.message}`);
      }
    }

    // Secondary Sort in memory to ensure THIS user's pinned status is respected correctly
    const processedConversations = await Promise.all(
      conversations.map(async (c) => {
        const obj = (c as any).toObject
          ? (c as any).toObject({ getters: true })
          : c;

        // Attach companyName, companyLogo (from ClientProfile) and sellerAvatar (from SellerProfile) to participants
        for (const p of obj.participants || []) {
          const uid = p?.userId?._id?.toString() || p?.userId?.toString();
          const cp = uid ? clientProfileMap.get(uid) : null;
          const sp = uid ? sellerProfileMap.get(uid) : null;
          if (p?.userId && typeof p.userId === 'object') {
            const companyName = cp?.companyName || p.userId.employerData?.companyName;
            const companyLogo = cp?.companyLogo || p.userId.employerData?.companyLogo;
            if (companyName) {
              p.userId.companyName = companyName;
            }
            if (companyLogo) {
              p.userId.companyLogo = companyLogo;
              if (!p.userId.avatar) {
                p.userId.avatar = companyLogo;
              }
            }
            // Attach seller profile avatar — always overrides stale User.avatar for freelancers
            if (sp) {
              p.userId.sellerAvatar = sp.avatar || null;
              p.userId.professionalTitle = sp.professionalTitle || null;
              // If user has no avatar yet, use sellerProfile avatar
              if (!p.userId.avatar && sp.avatar) {
                p.userId.avatar = sp.avatar;
              }
            }
          }
        }

        // Move our specific pinned status to a top-level temporary property for easier sorting/frontend logic
        const me = obj.participants?.find(
          (p) =>
            p?.userId?._id?.toString() === userId ||
            p?.userId?.toString() === userId,
        );
        obj.isPinnedForMe = me?.isPinned || false;
        obj.lastActivityAt = this.getConversationActivityTime(obj);

        // Hide lastMessage if it's been deleted for this user OR if the chat was cleared after it was sent
        if (obj.lastMessage) {
          const me = obj.participants?.find(
            (p) =>
              p?.userId?._id?.toString() === userId ||
              p?.userId?.toString() === userId,
          );
          const clearedAt = me?.clearedAt ? new Date(me.clearedAt).getTime() : 0;
          const messageCreatedAt = obj.lastMessage.createdAt
            ? new Date(obj.lastMessage.createdAt).getTime()
            : 0;

          const isDeleted = obj.lastMessage.deletedFor?.some(
            (id) => id && id.toString() === userId.toString(),
          );
          const isCleared = clearedAt > messageCreatedAt;

          if (isDeleted && this.messagesService) {
            obj.lastMessage = await this.messagesService.getLastMessageForUser(
              obj._id.toString(),
              userId,
            );
          } else if (isDeleted || isCleared) {
            obj.lastMessage = null;
          }
        }
        return obj;
      }),
    );

    // Final sort: pinned first, then actual last-message activity time.
    processedConversations.sort((a, b) => {
      if (a.isPinnedForMe && !b.isPinnedForMe) return -1;
      if (!a.isPinnedForMe && b.isPinnedForMe) return 1;
      return b.lastActivityAt - a.lastActivityAt;
    });

    // Deduplicate in-memory to ensure only the most active direct conversation with each user is displayed
    const seenDirectRecipients = new Set<string>();
    const deduplicatedConversations = processedConversations.filter((c) => {
      const isGroup = c.isGroup || c.type === 'group' || c.type === 'community_group' || c.type === 'announcement';
      const isWorkroom = c.type === 'workroom_chat' || !!c.freelanceOrderId;
      if (isGroup || isWorkroom) {
        return true;
      }
      const other = c.participants?.find(
        (p) =>
          p?.userId?._id?.toString() !== userId &&
          p?.userId?.toString() !== userId,
      );
      const otherId = other?.userId?._id?.toString() || other?.userId?.toString();
      if (otherId) {
        if (seenDirectRecipients.has(otherId)) {
          return false;
        }
        seenDirectRecipients.add(otherId);
      } else {
        const selfId = c._id.toString();
        if (seenDirectRecipients.has(selfId)) {
          return false;
        }
        seenDirectRecipients.add(selfId);
      }
      return true;
    });

    return {
      conversations: deduplicatedConversations,
      total,
      hasMore: conversations.length === limit,
    };
  }

  async togglePin(
    conversationId: string,
    userId: string,
  ): Promise<Conversation> {
    const conversation = await this.conversationModel.findById(conversationId);
    if (!conversation) throw new NotFoundException('Conversation not found');

    const participant = conversation.participants.find(
      (p) => p.userId.toString() === userId,
    );
    if (!participant) throw new ForbiddenException('Not a participant');

    const isPinned = !participant.isPinned;

    const updated = await this.conversationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(conversationId),
          'participants.userId': new Types.ObjectId(userId),
        },
        {
          $set: { 'participants.$.isPinned': isPinned },
        },
        { returnDocument: 'after' },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    return updated as any;
  }

  async toggleArchive(
    conversationId: string,
    userId: string,
    explicitIsArchived?: boolean,
  ): Promise<Conversation> {
    const conversation = await this.conversationModel.findById(conversationId);
    if (!conversation) throw new NotFoundException('Conversation not found');

    const participant = conversation.participants.find(
      (p) => p.userId.toString() === userId,
    );
    if (!participant) throw new ForbiddenException('Not a participant');

    const currentlyArchived = Boolean(
      participant.isArchived ||
      (conversation as any).freelanceStatus === FreelanceConversationStatus.ARCHIVED,
    );

    const isArchived = typeof explicitIsArchived === 'boolean'
      ? explicitIsArchived
      : !currentlyArchived;

    const setFields: Record<string, any> = {
      'participants.$.isArchived': isArchived,
    };

    if (!isArchived) {
      if ((conversation as any).freelanceStatus === FreelanceConversationStatus.ARCHIVED) {
        setFields.freelanceStatus = FreelanceConversationStatus.ACTIVE;
      }
    } else {
      if (
        (conversation as any).moduleScope === ModuleScope.FREELANCE ||
        (conversation as any).type === ConversationType.GENERAL_CHAT
      ) {
        setFields.freelanceStatus = FreelanceConversationStatus.ARCHIVED;
      }
    }

    const updated = await this.conversationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(conversationId),
          'participants.userId': new Types.ObjectId(userId),
        },
        {
          $set: setFields,
        },
        { returnDocument: 'after' },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email employerData roles role',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    return updated as any;
  }

  async findById(id: string, userId?: string): Promise<Conversation> {
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Invalid conversation ID');
    }
    const conversation = await this.conversationModel
      .findById(id)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email employerData roles role',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .populate({
        path: 'freelanceOrderId',
        select: 'title status totalAmount currency orderDisplayId milestones gigId clientId freelancerId',
        populate: [
          { path: 'clientId', select: 'firstName lastName username avatar email employerData' },
        ],
      })
      .exec();
    if (!conversation) throw new NotFoundException('Conversation not found');
    const obj = conversation.toObject({ getters: true }) as any;

    // Attach companyName/companyLogo (ClientProfile) and sellerAvatar/professionalTitle (SellerProfile) for participants in findById
    const participantUserIds: Types.ObjectId[] = [];
    for (const p of obj.participants || []) {
      const rawUid = p.userId?._id || p.userId;
      if (rawUid && Types.ObjectId.isValid(rawUid.toString())) {
        participantUserIds.push(new Types.ObjectId(rawUid.toString()));
      }
    }
    if (participantUserIds.length > 0) {
      const clientProfileMap = new Map<string, any>();
      const sellerProfileMap = new Map<string, any>();
      try {
        const clientProfileModel = this.conversationModel.db.model('ClientProfile');
        const clientProfiles = await clientProfileModel
          .find({ userId: { $in: participantUserIds } })
          .select('userId companyName companyLogo location')
          .lean()
          .exec();
        for (const cp of (clientProfiles as any[] || [])) {
          if (cp.userId) {
            clientProfileMap.set(cp.userId.toString(), cp);
          }
        }
      } catch (err: any) {
        this.logger.warn(`findById: Failed to load client profiles: ${err?.message}`);
      }
      try {
        const sellerProfileModel = this.conversationModel.db.model('SellerProfile');
        const sellerProfiles = await sellerProfileModel
          .find({ userId: { $in: participantUserIds } })
          .select('userId avatar professionalTitle')
          .lean()
          .exec();
        for (const sp of (sellerProfiles as any[] || [])) {
          if (sp.userId) {
            sellerProfileMap.set(sp.userId.toString(), sp);
          }
        }
      } catch (err: any) {
        this.logger.warn(`findById: Failed to load seller profiles: ${err?.message}`);
      }
      for (const p of obj.participants || []) {
        const uid = p?.userId?._id?.toString() || p?.userId?.toString();
        const cp = uid ? clientProfileMap.get(uid) : null;
        const sp = uid ? sellerProfileMap.get(uid) : null;
        if (p?.userId && typeof p.userId === 'object') {
          const companyName = cp?.companyName || p.userId.employerData?.companyName;
          const companyLogo = cp?.companyLogo || p.userId.employerData?.companyLogo;
          if (companyName) {
            p.userId.companyName = companyName;
          }
          if (companyLogo) {
            p.userId.companyLogo = companyLogo;
            if (!p.userId.avatar) {
              p.userId.avatar = companyLogo;
            }
          }
          if (sp) {
            p.userId.sellerAvatar = sp.avatar || null;
            p.userId.professionalTitle = sp.professionalTitle || null;
            if (!p.userId.avatar && sp.avatar) {
              p.userId.avatar = sp.avatar;
            }
          }
        }
      }
    }
    // Hide lastMessage if it's been deleted for this user OR if the chat was cleared after it was sent
    if (userId && obj.lastMessage) {
      const me = obj.participants.find(
        (p) =>
          p.userId?._id?.toString() === userId ||
          p.userId?.toString() === userId,
      );
      const clearedAt = me?.clearedAt ? new Date(me.clearedAt).getTime() : 0;
      const messageCreatedAt = new Date(obj.lastMessage.createdAt).getTime();

      const isDeleted = obj.lastMessage.deletedFor?.some(
        (id) => id.toString() === userId.toString(),
      );
      const isCleared = clearedAt > messageCreatedAt;

      if (isDeleted && this.messagesService) {
        obj.lastMessage = await this.messagesService.getLastMessageForUser(
          obj._id.toString(),
          userId,
        );
      } else if (isDeleted || isCleared) {
        obj.lastMessage = null;
      }
    }

    return obj;
  }

  /**
   * Find the GENERAL_CHAT conversation between exactly two specific users.
   * Uses the same participant-pair lookup pattern as create().
   */
  async findGeneralChatBetween(
    userIdA: string,
    userIdB: string,
  ): Promise<Conversation | null> {
    if (!Types.ObjectId.isValid(userIdA) || !Types.ObjectId.isValid(userIdB)) {
      return null;
    }
    return this.conversationModel
      .findOne({
        type: ConversationType.GENERAL_CHAT,
        $expr: { $eq: [{ $size: '$participants' }, 2] },
        'participants.userId': {
          $all: [
            new Types.ObjectId(userIdA),
            new Types.ObjectId(userIdB),
          ],
        },
      })
      .exec() as any;
  }

  /**
   * Set freelanceStatus on a conversation document by its Mongo _id.
   * Used by activateOrder() to archive the old GENERAL_CHAT.
   */
  async setFreelanceStatus(
    conversationId: string,
    status: FreelanceConversationStatus,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(conversationId)) {
      this.logger.warn(`setFreelanceStatus: invalid conversationId ${conversationId}`);
      return;
    }
    await this.conversationModel
      .updateOne(
        { _id: new Types.ObjectId(conversationId) },
        { $set: { freelanceStatus: status } },
      )
      .exec();
  }

  /**
   * Set the freelanceOrderId on a conversation document by its Mongo _id.
   * Used by activateOrder() to link the new WORKROOM_CHAT to the order.
   */
  async setFreelanceOrderId(
    conversationId: string,
    orderId: Types.ObjectId,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(conversationId)) {
      this.logger.warn(`setFreelanceOrderId: invalid conversationId ${conversationId}`);
      return;
    }
    await this.conversationModel
      .updateOne(
        { _id: new Types.ObjectId(conversationId) },
        { $set: { freelanceOrderId: orderId } },
      )
      .exec();
  }

  async findWorkroomConversation(orderId: string): Promise<Conversation | null> {
    if (!orderId) return null;
    const isMongoId = Types.ObjectId.isValid(orderId);
    const objId = isMongoId ? new Types.ObjectId(orderId) : null;

    const queryConditions: any[] = [];
    if (objId) queryConditions.push({ freelanceOrderId: objId });
    queryConditions.push({ freelanceOrderId: orderId });

    let conv = await this.conversationModel
      .findOne({
        type: ConversationType.WORKROOM_CHAT,
        $or: queryConditions,
      })
      .populate('lastMessage')
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('freelanceOrderId', 'title status totalAmount currency orderDisplayId milestones gigId')
      .exec();

    if (!conv) {
      try {
        const db = this.conversationModel.db;
        const orderQueries: any[] = [];
        if (objId) orderQueries.push({ _id: objId });
        orderQueries.push({ orderId: orderId });

        let order = await db.collection('freelanceorders').findOne({ $or: orderQueries });
        if (!order) {
          order = await db.collection('orders').findOne({ $or: orderQueries });
        }

        if (order) {
          const clientId = order.clientId || (order as any).buyerId || (order as any).userId;
          const freelancerId = order.freelancerId || (order as any).sellerId;
          if (clientId && freelancerId) {
            const newConv = await this.create(
              {
                type: ConversationType.WORKROOM_CHAT,
                participantIds: [freelancerId.toString()],
              },
              clientId.toString(),
            );
            await this.setFreelanceOrderId((newConv as any)._id.toString(), order._id);
            await this.setFreelanceStatus((newConv as any)._id.toString(), FreelanceConversationStatus.MOVED_TO_WORKROOM);
            conv = await this.conversationModel
              .findById((newConv as any)._id)
              .populate('lastMessage')
              .populate('participants.userId', 'firstName lastName username avatar email')
              .populate('freelanceOrderId', 'title status totalAmount currency orderDisplayId milestones gigId')
              .exec();
          }
        }
      } catch (err: any) {
        this.logger.warn(`findWorkroomConversation auto-creation fallback error: ${err?.message}`);
      }
    }

    return conv;
  }

  async updateLastMessage(
    conversationId: string,
    messageId: string,
    senderId: string,
    excludedUserIds: string[] = [],
  ) {
    const excludedObjectIds = Array.from(
      new Set([senderId, ...excludedUserIds].filter(Boolean)),
    ).map((id) => new Types.ObjectId(id));

    await this.conversationModel
      .updateOne(
        { _id: new Types.ObjectId(conversationId) },
        {
          $set: {
            lastMessage: new Types.ObjectId(messageId),
            lastMessageAt: new Date(),
          },
          $inc: { 'participants.$[elem].unreadCount': 1 },
        },
        {
          arrayFilters: [
            { 'elem.userId': { $nin: excludedObjectIds } },
          ],
        },
      )
      .exec();

    return this.conversationModel
      .findById(conversationId)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();
  }

  async resetLastMessageIfNeeded(conversationId: string, deletedMessageId: string) {
    try {
      const conversation = await this.conversationModel.findById(conversationId);
      if (!conversation) return;

      const delObjId = Types.ObjectId.isValid(deletedMessageId) ? new Types.ObjectId(deletedMessageId) : null;

      if (conversation.lastMessage?.toString() === deletedMessageId?.toString()) {
        const newLastMessage = await this.conversationModel.db
          .model('Message')
          .findOne({
            conversationId: new Types.ObjectId(conversationId),
            _id: { $ne: delObjId || deletedMessageId },
          })
          .sort({ createdAt: -1 })
          .exec();

        await this.conversationModel.updateOne(
          { _id: new Types.ObjectId(conversationId) },
          {
            $set: {
              lastMessage: newLastMessage ? newLastMessage._id : null,
              lastMessageAt: (newLastMessage as any)?.createdAt || conversation.createdAt || null,
            },
          },
        );
      }
    } catch (err: any) {
      this.logger.error(`Failed to reset last message: ${err.message}`);
    }
  }

  private getConversationActivityTime(conversation: any): number {
    const lastMessageCreatedAt = conversation?.lastMessage?.createdAt;
    if (lastMessageCreatedAt) {
      const parsed = new Date(lastMessageCreatedAt).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }

    const updatedAt = conversation?.updatedAt;
    if (updatedAt) {
      const parsed = new Date(updatedAt).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }

    const createdAt = conversation?.createdAt;
    if (createdAt) {
      const parsed = new Date(createdAt).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }

    return 0;
  }

  async pinMessage(conversationId: string, messageId: string, userId: string) {
    const updated = await this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        { $addToSet: { pinnedMessages: new Types.ObjectId(messageId) } },
        { returnDocument: 'after' },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && updated) {
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', updated);

      if (this.messagesService) {
        try {
          const message =
            await this.messagesService['messageModel'].findById(messageId);
          if (message) {
            const messageObj = message.toObject ? message.toObject() : message;
            this.messagingGateway.server
              .to(`conversation:${conversationId}`)
              .emit('message:pin', { conversationId, messageId });
            this.messagingGateway
              .sendMessagePushNotification(messageObj, userId, 'pin')
              .catch((e) => console.error(e));
          }
        } catch (e) {
          this.logger.error('Failed to send pin notification', e);
        }
      }
    }
    return updated;
  }

  async unpinMessage(
    conversationId: string,
    messageId: string,
    userId: string,
  ) {
    const updated = await this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        { $pull: { pinnedMessages: new Types.ObjectId(messageId) } },
        { returnDocument: 'after' },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && updated) {
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', updated);
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('message:unpin', { conversationId, messageId });
    }
    return updated;
  }

  async unpinMessages(conversationId: string, messageIds: string[]) {
    if (!conversationId || !messageIds || messageIds.length === 0) return null;
    const objectIds = messageIds
      .filter((id) => id && Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (objectIds.length === 0) return null;

    const updated = await this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        { $pull: { pinnedMessages: { $in: objectIds } } },
        { returnDocument: 'after' },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && updated) {
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', updated);
      messageIds.forEach((mId) => {
        this.messagingGateway.server
          .to(`conversation:${conversationId}`)
          .emit('message:unpin', { conversationId, messageId: mId });
      });
    }
    return updated;
  }

  async markAsRead(conversationId: string, userId: string) {
    const convIdStr = conversationId?.toString();
    const userIdStr = userId?.toString();

    if (!convIdStr || !userIdStr) {
      throw new BadRequestException('Missing conversationId or userId');
    }
    if (
      !Types.ObjectId.isValid(convIdStr) ||
      !Types.ObjectId.isValid(userIdStr)
    ) {
      throw new BadRequestException('Invalid ObjectId format');
    }

    try {
      const result = await this.conversationModel
        .findOneAndUpdate(
          {
            _id: new Types.ObjectId(convIdStr),
            'participants.userId': new Types.ObjectId(userIdStr),
          },
          { $set: { 'participants.$.unreadCount': 0 } },
          { returnDocument: 'after' },
        )
        .exec();

      try {
        await this.messagesService.markAllAsRead(convIdStr, userIdStr);
      } catch (msgErr: any) {
        this.logger.warn(`[ConversationsService] Warning marking messages read for ${convIdStr}: ${msgErr?.message}`);
      }

      if (this.messagingGateway?.server) {
        this.messagingGateway.server
          .to(`conversation:${convIdStr}`)
          .emit('messages-read', {
            conversationId: convIdStr,
            userId: userIdStr,
            readAt: new Date(),
          });
      }

      return result || { success: true };
    } catch (error: any) {
      this.logger.error(
        `[ConversationsService] markAsRead Error for ${conversationId}:`,
        error,
      );
      throw new InternalServerErrorException(error?.message || 'Failed to mark as read');
    }
  }

  async markAsUnread(conversationId: string, userId: string) {
    if (!conversationId || !Types.ObjectId.isValid(conversationId) || !userId || !Types.ObjectId.isValid(userId)) {
      return null;
    }
    try {
      const result = await this.conversationModel.updateOne(
        { _id: new Types.ObjectId(conversationId), 'participants.userId': new Types.ObjectId(userId) },
        { $set: { 'participants.$.unreadCount': 1 } },
      );

      if (this.messagingGateway?.server) {
        this.messagingGateway.server
          .to(`user:${userId}`)
          .emit('conversation-unread', {
            conversationId,
            userId,
          });
      }
      return result;
    } catch (error) {
      this.logger.error(
        `[ConversationsService] markAsUnread Error for ${conversationId}:`,
        error,
      );
      throw error;
    }
  }

  async markAllAsReadGlobally(userId: string) {
    if (!userId) return { success: true, updatedCount: 0 };
    const validUserId = Types.ObjectId.isValid(userId) ? new Types.ObjectId(userId) : userId;

    try {
      const conversations = await this.conversationModel
        .find({
          participants: {
            $elemMatch: {
              userId: validUserId,
              unreadCount: { $gt: 0 },
            },
          },
        })
        .exec();

      if (conversations.length === 0) return { success: true, updatedCount: 0 };

      // Update unread count for matching participants safely
      await this.conversationModel
        .updateMany(
          {
            participants: {
              $elemMatch: {
                userId: validUserId,
                unreadCount: { $gt: 0 },
              },
            },
          },
          { $set: { 'participants.$[elem].unreadCount': 0 } },
          { arrayFilters: [{ 'elem.userId': validUserId }] },
        )
        .exec();

      const readAt = new Date();
      for (const conv of conversations) {
        try {
          await this.messagesService.markAllAsRead(conv._id.toString(), userId);
          if (this.messagingGateway?.server) {
            this.messagingGateway.server
              .to(`conversation:${conv._id.toString()}`)
              .emit('messages-read', {
                conversationId: conv._id.toString(),
                userId,
                readAt,
              });
          }
        } catch (subErr) {
          this.logger.error(`[ConversationsService] Error marking individual conv as read ${conv._id}:`, subErr);
        }
      }

      return { success: true, updatedCount: conversations.length };
    } catch (error) {
      this.logger.error(
        `[ConversationsService] markAllAsReadGlobally Error:`,
        error,
      );
      // Return success false instead of throwing 500 to prevent frontend unhandled exception crash
      return { success: false, error: (error as any)?.message || 'Failed to mark all as read' };
    }
  }

  async addParticipants(
    conversationId: string,
    newUserIds: string[],
    requesterId: string,
  ): Promise<Conversation> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    const requester = conv.participants.find(
      (p) => p.userId.toString() === requesterId,
    );
    if (!requester) throw new ForbiddenException('Not a participant');

    if (conv.settings?.groupPermissions) {
      const perms = conv.settings.groupPermissions;
      if (perms.addMembers === false && requester.role !== MemberRole.ADMIN) {
        throw new ForbiddenException('Only admins can add members to this group');
      }
    }

    const existingIds = new Set(
      conv.participants.map((p) => p.userId.toString()),
    );
    // Also check pending participants
    const pendingIds = new Set(
      (conv.pendingParticipants || []).map((id) => id.toString()),
    );
    
    const toAdd = newUserIds.filter((id) => !existingIds.has(id) && !pendingIds.has(id));

    if (toAdd.length > 0) {
      const perms = conv.settings?.groupPermissions;
      const requiresApproval = perms?.approveMembers && requester.role !== MemberRole.ADMIN;

      if (requiresApproval) {
        await this.conversationModel
          .findByIdAndUpdate(conversationId, {
            $addToSet: {
              pendingParticipants: {
                $each: toAdd.map((id) => new Types.ObjectId(id)),
              },
            },
          })
          .exec();
      } else {
        await this.conversationModel
          .findByIdAndUpdate(conversationId, {
            $push: {
              participants: {
                $each: toAdd.map((id) => ({
                  userId: new Types.ObjectId(id),
                  role: MemberRole.MEMBER,
                  joinedAt: new Date(),
                })),
              },
            },
          })
          .exec();
      }
    }

    const populated = await this.conversationModel
      .findById(conversationId)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (!populated)
      throw new NotFoundException('Failed to retrieve populated conversation');

    const populatedObj = (populated as any).toObject
      ? (populated as any).toObject()
      : populated;

    // Notify new users so they immediately see the conversation
    if (this.messagingGateway?.server && toAdd.length > 0) {
      toAdd.forEach((userId) => {
        this.messagingGateway.server
          .to(`user_${userId}`)
          .emit('conversation:joined', populatedObj);
      });
    }

    // Emit activity + notification for each new member added to a non-community group
    const isCommunityRelated = !!conv.communityId;
    if (!isCommunityRelated && toAdd.length > 0 && this.activityService) {
      for (const userId of toAdd) {
        try {
          await this.activityService.create({
            userId,
            actorId: requesterId,
            type: 'group_added',
            entityType: 'conversation',
            entityId: conversationId,
            content: `You have been added to the group "${conv.name || 'a group chat'}"`,
            metadata: { conversationId, conversationName: conv.name },
          });
        } catch (e) {
          this.logger.error(
            `Failed to create group_added activity: ${e.message}`,
          );
        }
      }
    }

    // Broadcast participant update to the whole conversation room
    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', populatedObj);
    }

    // If this conversation belongs to a community, handle community membership synchronization
    const communityId = conv.communityId;
    if (communityId && toAdd.length > 0) {
      try {
        const communityModel = this.conversationModel.db.model('Community');

        if (communityModel) {
          // Add them to the community members list
          await communityModel.findByIdAndUpdate(communityId, {
            $addToSet: {
              members: { $each: toAdd.map((id) => new Types.ObjectId(id)) },
            },
          });

          const communityObj = await communityModel.findById(communityId);

          // Recursive call for announcement group synchronization
          // Skip if this already IS the announcement group to prevent infinite loop
          if (
            communityObj &&
            communityObj.announcementGroupId &&
            communityObj.announcementGroupId.toString() !== conversationId
          ) {
            await this.addParticipants(
              communityObj.announcementGroupId.toString(),
              toAdd,
              requesterId,
            );
          }

          // Fetch fully populated community to notify members
          const updatedCommunity = await communityModel
            .findById(communityId)
            .populate({
              path: 'groups',
              populate: [
                {
                  path: 'lastMessage',
                  populate: {
                    path: 'senderId',
                    select: 'firstName lastName name',
                  },
                },
                {
                  path: 'participants.userId',
                  select: 'firstName lastName username avatar email',
                },
              ],
            })
            .populate('members', 'firstName lastName username avatar email')
            .exec();

          if (updatedCommunity) {
            const communityJson = updatedCommunity.toObject
              ? updatedCommunity.toObject()
              : updatedCommunity;

            // 1. Notify the NEW members that they joined a community
            if (this.messagingGateway?.server) {
              toAdd.forEach((userId) => {
                this.messagingGateway.server
                  .to(`user_${userId}`)
                  .emit('community:joined', communityJson);
              });
            }

            // 2. Create activity + notification for each new community member
            if (this.activityService) {
              const communityName = updatedCommunity.name || 'a community';
              const groupName = conv.name || 'a group';
              const isAnnouncementGroup =
                communityObj?.announcementGroupId?.toString() ===
                conversationId;

              for (const userId of toAdd) {
                // community_added: added to the community itself
                if (!isAnnouncementGroup) {
                  try {
                    await this.activityService.create({
                      userId,
                      actorId: requesterId,
                      type: 'community_added',
                      entityType: 'community',
                      entityId: communityId.toString(),
                      content: `You have been added to the community "${communityName}"`,
                      metadata: {
                        communityId: communityId.toString(),
                        communityName,
                      },
                    });
                  } catch (e) {
                    this.logger.error(
                      `Failed to create community_added activity: ${e.message}`,
                    );
                  }
                }

                // group_added: notify them they were added to this specific group
                try {
                  await this.activityService.create({
                    userId,
                    actorId: requesterId,
                    type: 'group_added',
                    entityType: 'conversation',
                    entityId: conversationId,
                    content: `You have been added to the group "${groupName}" in "${communityName}"`,
                    metadata: {
                      conversationId,
                      conversationName: groupName,
                      communityId: communityId.toString(),
                      communityName,
                    },
                  });
                } catch (e) {
                  this.logger.error(
                    `Failed to create group_added activity: ${e.message}`,
                  );
                }
              }
            }

            // 3. Notify ALL existing members that the community was updated (e.g. member count)
            if (this.messagingGateway?.server) {
              updatedCommunity.members.forEach((member: any) => {
                const mId = member._id?.toString() || member.toString();
                if (!toAdd.includes(mId)) {
                  this.messagingGateway.server
                    .to(`user_${mId}`)
                    .emit('community:updated', communityJson);
                }
              });
            }
          }
        }
      } catch (err) {
        this.logger.error(
          `Error syncing community membership in addParticipants: ${err.message}`,
        );
      }
    }

    return populatedObj;
  }

  async removeParticipant(
    conversationId: string,
    targetUserId: string,
    requesterId: string,
  ): Promise<Conversation> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    const reqIdStr = requesterId?.toString();
    const requesterParticipant = conv.participants.find((p: any) => {
      const pId = typeof p.userId === 'object' ? p.userId?._id || p.userId?.id : p.userId;
      return pId?.toString() === reqIdStr;
    });
    const isCreator = conv.createdBy?.toString() === reqIdStr;
    const isAdmin = requesterParticipant?.role === MemberRole.ADMIN || isCreator;

    if (!isAdmin) {
      throw new ForbiddenException('Only group admins can remove participants');
    }

    await this.conversationModel
      .findByIdAndUpdate(conversationId, {
        $pull: {
          participants: { userId: new Types.ObjectId(targetUserId) },
        },
      })
      .exec();

    const populated = await this.conversationModel
      .findById(conversationId)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (!populated) {
      throw new NotFoundException('Failed to retrieve populated conversation');
    }

    const populatedObj = (populated as any).toObject
      ? (populated as any).toObject()
      : populated;

    if (this.messagingGateway?.server) {
      // Notify remaining participants
      this.messagingGateway.server
        .to(`chat_${conversationId}`)
        .emit('conversation:updated', populatedObj);

      // Notify removed user
      this.messagingGateway.server
        .to(`user_${targetUserId}`)
        .emit('conversation:left', { conversationId });
    }

    return populatedObj;
  }

  async muteConversation(
    conversationId: string,
    userId: string,
    duration: number, // hours, 0 for always
  ): Promise<any> {
    const mutedUntil =
      duration > 0
        ? new Date(Date.now() + duration * 60 * 60 * 1000)
        : new Date(2099, 11, 31); // Far future

    return this.conversationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(conversationId),
          'participants.userId': new Types.ObjectId(userId),
        },
        { $set: { 'participants.$.mutedUntil': mutedUntil } },
        { new: true },
      )
      .exec();
  }

  async unmuteConversation(
    conversationId: string,
    userId: string,
  ): Promise<any> {
    return this.conversationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(conversationId),
          'participants.userId': new Types.ObjectId(userId),
        },
        { $set: { 'participants.$.mutedUntil': null } },
        { new: true },
      )
      .exec();
  }

  async updateDisappearingMessages(
    conversationId: string,
    enabled: boolean,
    duration: number, // in seconds
    userId: string,
  ): Promise<any> {
    const updated = await this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        {
          $set: {
            'settings.disappearingMessages': { enabled, duration },
          },
        },
        { new: true },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .exec();

    // Notify participants via socket
    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation-updated', updated);
    }

    if (this.messagesService) {
      try {
        const daysCount = Math.round(duration / 86400);
        const durationText =
          duration >= 86400
            ? (daysCount === 1 ? '1 day' : `${daysCount} days`)
            : `${Math.round(duration / 3600)} hours`;

        const content = enabled
          ? `turned on disappearing messages. New messages will disappear after ${durationText}.`
          : `turned off disappearing messages.`;

        const systemMsg = await this.messagesService.create(
          {
            conversationId,
            content,
            type: 'system',
          } as any,
          userId,
        );

        const msgObj = systemMsg.toObject ? systemMsg.toObject() : systemMsg;
        if (this.messagingGateway) {
          this.messagingGateway.broadcastMessage(msgObj);
        }
      } catch (err) {
        this.logger.error(
          `Failed to create system message for disappearing settings: ${err.message}`,
        );
      }
    }

    return updated;
  }

  async update(
    id: string,
    updateDto: { name?: string; avatar?: string; description?: string },
    requesterId: string,
  ): Promise<any> {
    const conversation = await this.conversationModel.findById(id);
    if (!conversation) throw new NotFoundException('Conversation not found');

    // For groups, check if requester is a participant of the group
    if (!this.isDirectLike(conversation.type)) {
      const p = conversation.participants.find((p) => {
        const pUserId = (p.userId as any)._id
          ? (p.userId as any)._id
          : p.userId;
        const uIdStr = pUserId?._id
          ? pUserId._id.toString()
          : pUserId?.toString();
        return uIdStr === requesterId.toString();
      });
      if (!p) {
        throw new ForbiddenException('Only group members can update group details');
      }

      if (conversation.settings?.groupPermissions) {
        const perms = conversation.settings.groupPermissions;
        if (perms.editSettings === false && p.role !== MemberRole.ADMIN) {
          throw new ForbiddenException('Only admins can update group details');
        }
      }
    } else {
      throw new ForbiddenException('Cannot update direct chat details');
    }

    if (updateDto.name !== undefined)
      (conversation as any).name = updateDto.name;
    if (updateDto.avatar !== undefined)
      (conversation as any).avatar = updateDto.avatar;
    if (updateDto.description !== undefined)
      (conversation as any).description = updateDto.description;

    await conversation.save();

    // Populate for response
    const populated = await this.conversationModel
      .findById(conversation._id)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    // Notify participants via socket
    if (this.messagingGateway?.server && populated) {
      populated.participants.forEach((p) => {
        const pUserId = (p.userId as any)._id
          ? (p.userId as any)._id
          : p.userId;
        const uIdStr = pUserId?.toString();
        if (uIdStr) {
          this.messagingGateway.server
            .to(`user_${uIdStr}`)
            .emit('conversation:updated', populated);
        }
      });
    }

    return populated;
  }

  async joinCommunityGroup(
    conversationId: string,
    userId: string,
  ): Promise<Conversation> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Group not found');

    const isGroupChat =
      conv.type === ConversationType.GROUP ||
      conv.type === ConversationType.COMMUNITY_GROUP ||
      conv.type === ConversationType.ANNOUNCEMENT;

    if (!isGroupChat) {
      throw new ForbiddenException(
        'Only group conversations can be joined via invite link',
      );
    }

    // If this group belongs to a community, auto-add user to community members as well
    if (conv.communityId) {
      try {
        const communityModel = this.conversationModel.db.model('Community');
        await communityModel.findByIdAndUpdate(conv.communityId, {
          $addToSet: { members: new Types.ObjectId(userId) },
        });
      } catch (err) {
        // Ignore community update error if non-fatal
      }
    }

    const normUserId = userId.toString();
    const isAlreadyParticipant = conv.participants.some(
      (p) => (p.userId?._id || p.userId?.id || p.userId)?.toString() === normUserId,
    );

    if (isAlreadyParticipant) {
      const populated = await this.conversationModel
        .findById(conversationId)
        .populate(
          'participants.userId',
          'firstName lastName username avatar email',
        )
        .populate('lastMessage')
        .populate('communityId', 'name avatar')
        .exec();
      return populated as any;
    }

    await this.conversationModel
      .findByIdAndUpdate(conversationId, {
        $push: {
          participants: {
            userId: new Types.ObjectId(userId),
            role: MemberRole.MEMBER,
            joinedAt: new Date(),
          },
        },
      })
      .exec();

    const populated = await this.conversationModel
      .findById(conversationId)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && populated) {
      this.messagingGateway.server
        .to(`user_${userId}`)
        .emit('conversation:joined', populated);
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', populated);
    }

    return populated as any;
  }

  async clearForUser(
    conversationId: string,
    userId: string,
  ): Promise<Conversation | null> {
    const updated = await this.conversationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(conversationId),
          'participants.userId': new Types.ObjectId(userId),
        },
        {
          $set: {
            'participants.$.clearedAt': new Date(),
            'participants.$.unreadCount': 0,
          },
        },
        { new: true },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    // Broadcast update only to this user
    if (this.messagingGateway?.server && updated) {
      this.messagingGateway.server
        .to(`user_${userId}`)
        .emit('conversation:updated', updated);
    }

    return updated;
  }

  async acceptInvite(
    conversationId: string,
    userId: string,
  ): Promise<Conversation> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    if (conv.status !== ConversationStatus.PENDING) {
      throw new BadRequestException('Conversation is not pending');
    }

    if (conv.createdBy.toString() === userId) {
      throw new ForbiddenException('Creator cannot accept their own invite');
    }

    const isParticipant = conv.participants.some(
      (p) => p.userId.toString() === userId,
    );
    if (!isParticipant) {
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    }

    const updated = await this.conversationModel
      .findByIdAndUpdate(
        conversationId,
        { status: ConversationStatus.ACCEPTED },
        { new: true },
      )
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && updated) {
      updated.participants.forEach((p) => {
        this.messagingGateway.server
          .to(`user_${p.userId._id}`)
          .emit('conversation:updated', updated);
      });
      this.messagingGateway.server
        .to(`conversation:${conversationId}`)
        .emit('conversation:updated', updated);
    }

    return updated as any;
  }

  async leaveConversation(
    conversationId: string,
    userId: string,
  ): Promise<{ success: true; deleted?: boolean }> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    if (this.isDirectLike(conv.type)) {
      throw new ForbiddenException('Direct chats cannot be left');
    }

    const isParticipant = conv.participants.some(
      (p) => p.userId.toString() === userId,
    );
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this group');
    }

    const remainingParticipants = conv.participants.filter(
      (p) => p.userId.toString() !== userId,
    );

    if (remainingParticipants.length == 0) {
      await this.deleteConversation(conversationId, userId);
      return { success: true, deleted: true };
    }

    const remainingAdmins = remainingParticipants.filter(
      (p) => p.role === MemberRole.ADMIN,
    );
    if (remainingAdmins.length === 0) {
      remainingParticipants[0].role = MemberRole.ADMIN;
    }

    conv.participants = remainingParticipants;
    await conv.save();

    const updated = await this.conversationModel
      .findById(conversationId)
      .populate(
        'participants.userId',
        'firstName lastName username avatar email',
      )
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server) {
      this.messagingGateway.server
        .to(`user_${userId}`)
        .emit('conversation:deleted', conversationId);

      if (updated) {
        updated.participants.forEach((p) => {
          const targetUserId =
            (p.userId as any)?._id?.toString?.() || p.userId.toString();
          this.messagingGateway.server
            .to(`user_${targetUserId}`)
            .emit('conversation:updated', updated);
        });
      }
    }

    return { success: true };
  }

  async deleteConversation(
    conversationId: string,
    userId: string,
  ): Promise<{ success: true }> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    const isParticipant = conv.participants.some((p) => {
      const pId = typeof p.userId === 'object' ? (p.userId as any)?._id || (p.userId as any)?.id : p.userId;
      return pId?.toString() === userId?.toString();
    });
    if (!isParticipant) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }

    if (!this.isDirectLike(conv.type)) {
      const isAdmin = conv.participants.some((p) => {
        const pId = typeof p.userId === 'object' ? (p.userId as any)?._id || (p.userId as any)?.id : p.userId;
        return pId?.toString() === userId?.toString() && p.role === MemberRole.ADMIN;
      });
      if (!isAdmin) {
        throw new ForbiddenException('Only admins can delete this group');
      }
    }

    await this.conversationModel.findByIdAndDelete(conversationId).exec();

    if (this.messagesService) {
      try {
        await this.messagesService['messageModel'].deleteMany({
          conversationId: conv._id,
        });
      } catch (e) { }
    }

    if (this.messagingGateway?.server) {
      conv.participants.forEach((p) => {
        this.messagingGateway.server
          .to(`user_${p.userId}`)
          .emit('conversation:deleted', conversationId);
      });
    }

    return { success: true };
  }

  async rejectInvite(conversationId: string, userId: string): Promise<void> {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    if (conv.status !== ConversationStatus.PENDING) {
      throw new BadRequestException('Conversation is not pending');
    }

    if (conv.createdBy.toString() === userId) {
      throw new ForbiddenException('Creator cannot reject their own invite');
    }

    const isParticipant = conv.participants.some(
      (p) => p.userId.toString() === userId,
    );
    if (!isParticipant) {
      throw new ForbiddenException(
        'You are not a participant in this conversation',
      );
    }

    // Since it's rejected, just delete it or update status. Deleting it is cleaner if it's direct message.
    await this.conversationModel.findByIdAndDelete(conversationId).exec();

    // Also might want to delete messages
    if (this.messagesService) {
      try {
        await this.messagesService['messageModel'].deleteMany({
          conversationId: conv._id,
        }); // Using bracket notation if messageModel is private
      } catch (e) { }
    }

    if (this.messagingGateway?.server) {
      conv.participants.forEach((p) => {
        this.messagingGateway.server
          .to(`user_${p.userId}`)
          .emit('conversation:deleted', conversationId);
      });
    }
  }

  async approveMemberRequest(conversationId: string, targetUserId: string, requesterId: string) {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    const requester = conv.participants.find(p => p.userId.toString() === requesterId);
    if (!requester || requester.role !== MemberRole.ADMIN) {
      throw new ForbiddenException('Only admins can approve member requests');
    }

    const targetIdStr = targetUserId.toString();
    const pendingIds = (conv.pendingParticipants || []).map(id => id.toString());
    
    if (!pendingIds.includes(targetIdStr)) {
      throw new BadRequestException('User is not in pending participants');
    }

    await this.conversationModel.findByIdAndUpdate(conversationId, {
      $pull: { pendingParticipants: new Types.ObjectId(targetUserId) },
      $push: {
        participants: {
          userId: new Types.ObjectId(targetUserId),
          role: MemberRole.MEMBER,
          joinedAt: new Date(),
        },
      },
    }).exec();

    const populated = await this.conversationModel
      .findById(conversationId)
      .populate('participants.userId', 'firstName lastName username avatar email')
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && populated) {
      populated.participants.forEach((p) => {
        this.messagingGateway.server
          .to(`user_${p.userId}`)
          .emit('conversation:updated', populated);
      });
    }

    return populated;
  }

  async rejectMemberRequest(conversationId: string, targetUserId: string, requesterId: string) {
    const conv = await this.conversationModel.findById(conversationId).exec();
    if (!conv) throw new NotFoundException('Conversation not found');

    const requester = conv.participants.find(p => p.userId.toString() === requesterId);
    if (!requester || requester.role !== MemberRole.ADMIN) {
      throw new ForbiddenException('Only admins can reject member requests');
    }

    const targetIdStr = targetUserId.toString();
    const pendingIds = (conv.pendingParticipants || []).map(id => id.toString());
    
    if (!pendingIds.includes(targetIdStr)) {
      throw new BadRequestException('User is not in pending participants');
    }

    await this.conversationModel.findByIdAndUpdate(conversationId, {
      $pull: { pendingParticipants: new Types.ObjectId(targetUserId) },
    }).exec();

    const populated = await this.conversationModel
      .findById(conversationId)
      .populate('participants.userId', 'firstName lastName username avatar email')
      .populate('lastMessage')
      .populate('communityId', 'name avatar')
      .exec();

    if (this.messagingGateway?.server && populated) {
      populated.participants.forEach((p) => {
        this.messagingGateway.server
          .to(`user_${p.userId}`)
          .emit('conversation:updated', populated);
      });
    }

    return populated;
  }
}
