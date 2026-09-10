import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  Logger,
  OnModuleInit,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { OnEvent } from '@nestjs/event-emitter';
import { WsJwtGuard } from '../../shared/guards/ws-jwt.guard.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { MessagesService } from '../messages/messages.service.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { CreateMessageDto } from '../messages/dto/create-message.dto.js';
import { UsersService } from '../users/users.service.js';
import { PushNotificationService as NotificationsService } from '../notification/push-notification.service.js';
import { Types } from 'mongoose';
import { makeOriginValidator } from '../../config/cors.config.js';

@WebSocketGateway({
  cors: {
    origin: makeOriginValidator(),
    credentials: true,
  },
  transports: ['polling', 'websocket'],
  namespace: '/',
})
@UseGuards(WsJwtGuard)
export class MessagingGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('MessagingGateway');
  private messagesService: MessagesService;
  private conversationsService: ConversationsService;
  private usersService: UsersService;

  constructor(
    private moduleRef: ModuleRef,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
    private readonly jwtService: JwtService,
  ) { }

  onModuleInit() {
    // Break injection cycle by resolving services lazily
    this.messagesService = this.moduleRef.get(MessagesService, {
      strict: false,
    });
    this.conversationsService = this.moduleRef.get(ConversationsService, {
      strict: false,
    });
    this.usersService = this.moduleRef.get(UsersService, {
      strict: false,
    });
  }

  // Local fallback memory stores for when Redis is disabled/offline
  private localOnlineSockets = new Map<string, Set<string>>();
  private localStatus = new Map<string, string>();
  private localLastSeen = new Map<string, string>();

  // ─── Presence: REDIS key helpers ────────────────────────────────────────────
  private onlineSocketsKey(userId: string) {
    return `presence:sockets:${userId}`;
  }
  private lastSeenKey(userId: string) {
    return `presence:last_seen:${userId}`;
  }
  private statusKey(userId: string) {
    return `presence:status:${userId}`;
  }

  /** Count how many active socket connections this user has across all server instances. */
  private async getSocketCount(redis: any, userId: string): Promise<number> {
    if (redis.isReady()) {
      const count = await redis.scard(this.onlineSocketsKey(userId));
      return count || 0;
    }
    return this.localOnlineSockets.get(userId)?.size || 0;
  }

  async handleConnection(client: Socket) {
    let userId: string;
    try {
      // derive token from auth handshake or headers
      const authHeader =
        client.handshake.auth?.token || client.handshake.headers?.authorization;
      if (!authHeader) throw new Error('No token');

      const token = authHeader.split(' ')[1] || authHeader;
      const payload = await this.jwtService.verifyAsync(token);
      userId = payload.sub;
    } catch (err) {
      this.logger.warn(
        `Client connection rejected: Insecure or missing token. ID: ${client.id}`,
      );
      client.disconnect();
      return;
    }

    client.data.userId = userId;
    client.join(`user_${userId}`);

    this.logger.log(`User connected: ${userId} (socket: ${client.id})`);

    try {
      const redis = this.redisService;
      if (redis.isReady()) {
        // Track this specific socket in a per-user SET (TTL 10 min as safety net)
        await redis.sadd(this.onlineSocketsKey(userId), client.id);
        await redis.expire(this.onlineSocketsKey(userId), 600);

        // Persist lastSeen timestamp whenever user connects
        await redis.set(
          this.lastSeenKey(userId),
          Date.now().toString(),
          86400 * 7,
        );

        // Set status to 'online' and persist
        await redis.set(this.statusKey(userId), 'online', 600);

        // Also ensure they are in the legacy online_users set
        await redis.sadd('presence:online_users', userId);

        // Build enriched initial presence snapshot for the newly connected client
        const rawOnline = await redis.smembers('presence:online_users');
        const enriched: Array<{
          userId: string;
          status: string;
          lastSeen: string | null;
        }> = [];
        for (const uid of rawOnline) {
          const status = (await redis.get(this.statusKey(uid))) || 'online';
          const lastSeen = await redis.get(this.lastSeenKey(uid));
          enriched.push({ userId: uid, status, lastSeen });
        }
        client.emit('presence-initial', enriched);
      } else {
        // Fallback in-memory behavior
        if (!this.localOnlineSockets.has(userId)) {
          this.localOnlineSockets.set(userId, new Set());
        }
        this.localOnlineSockets.get(userId)!.add(client.id);
        this.localLastSeen.set(userId, Date.now().toString());
        this.localStatus.set(userId, 'online');

        const enriched: Array<{
          userId: string;
          status: string;
          lastSeen: string | null;
        }> = [];
        for (const uid of this.localOnlineSockets.keys()) {
          if ((this.localOnlineSockets.get(uid)?.size || 0) > 0) {
            enriched.push({
              userId: uid,
              status: this.localStatus.get(uid) || 'online',
              lastSeen: this.localLastSeen.get(uid) || null,
            });
          }
        }
        client.emit('presence-initial', enriched);
      }
    } catch (err) {
      // Redis unavailable — fall back to legacy behaviour
      client.emit('presence-initial', []);
    }

    // Inform everyone this user is now online
    this.server.emit('presence-update', {
      userId,
      status: 'online',
      lastSeen: Date.now().toString(),
    });
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    if (!userId) return;

    this.logger.log(
      `User socket disconnected: ${userId} (socket: ${client.id})`,
    );

    try {
      const redis = this.redisService;
      const ts = Date.now().toString();

      if (redis.isReady()) {
        // Remove this specific socket from the user's socket set
        await redis.srem(this.onlineSocketsKey(userId), client.id);

        // Persist last seen timestamp on disconnect
        await redis.set(this.lastSeenKey(userId), ts, 86400 * 7);

        const remaining = await this.getSocketCount(redis, userId);
        if (remaining === 0) {
          // No more active connections — user is truly offline
          await redis.srem('presence:online_users', userId);
          await redis.del(this.statusKey(userId));
          this.server.emit('presence-update', {
            userId,
            status: 'offline',
            lastSeen: ts,
          });
          this.logger.log(`User fully offline: ${userId}`);
        }
      } else {
        // Fallback in-memory
        if (this.localOnlineSockets.has(userId)) {
          this.localOnlineSockets.get(userId)?.delete(client.id);
        }
        this.localLastSeen.set(userId, ts);

        const remaining = this.localOnlineSockets.get(userId)?.size || 0;
        if (remaining === 0) {
          this.localStatus.set(userId, 'offline');
          this.server.emit('presence-update', {
            userId,
            status: 'offline',
            lastSeen: ts,
          });
          this.logger.log(`User fully offline: ${userId}`);
        }
      }
    } catch (err) {
      // Redis unavailable — emit offline optimistically
      this.server.emit('presence-update', {
        userId,
        status: 'offline',
        lastSeen: Date.now().toString(),
      });
    }
  }

  /** Client emits this every ~30s to prove it's still alive. */
  @SubscribeMessage('presence:heartbeat')
  async handleHeartbeat(@ConnectedSocket() client: Socket) {
    const userId = client.data.userId;
    if (!userId) return;

    try {
      const redis = this.redisService;
      const ts = Date.now().toString();
      if (redis.isReady()) {
        // Refresh socket TTL
        await redis.expire(this.onlineSocketsKey(userId), 600);
        await redis.sadd(this.onlineSocketsKey(userId), client.id);
        // Refresh status TTL
        const currentStatus =
          (await redis.get(this.statusKey(userId))) || 'online';
        await redis.set(this.statusKey(userId), currentStatus, 600);
        // Update lastSeen
        await redis.set(this.lastSeenKey(userId), ts, 86400 * 7);
      } else {
        // Fallback in-memory
        if (!this.localOnlineSockets.has(userId)) {
          this.localOnlineSockets.set(userId, new Set());
        }
        this.localOnlineSockets.get(userId)!.add(client.id);
        this.localLastSeen.set(userId, ts);
        if (
          !this.localStatus.has(userId) ||
          this.localStatus.get(userId) === 'offline'
        ) {
          this.localStatus.set(userId, 'online');
        }
      }
    } catch (err) {
      this.logger.warn(
        `Presence heartbeat failed for user ${userId}: ${err.message}`,
      );
    }
  }

  /**
   * Client emits when tab visibility changes.
   * status: 'active' | 'away'
   */
  @SubscribeMessage('presence:status')
  async handlePresenceStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { status: 'active' | 'away' },
  ) {
    const userId = client.data.userId;
    if (!userId) return;

    const effectiveStatus = data.status === 'away' ? 'away' : 'online';

    try {
      const redis = this.redisService;
      const ts = Date.now().toString();
      if (redis.isReady()) {
        await redis.set(this.statusKey(userId), effectiveStatus, 600);
        await redis.set(this.lastSeenKey(userId), ts, 86400 * 7);
      } else {
        this.localStatus.set(userId, effectiveStatus);
        this.localLastSeen.set(userId, ts);
      }
      this.server.emit('presence-update', {
        userId,
        status: effectiveStatus,
        lastSeen: ts,
      });
    } catch (err) {
      this.logger.warn(
        `Presence status update failed for user ${userId}: ${err.message}`,
      );
    }
  }

  @SubscribeMessage('join-conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId;
    if (!userId) throw new WsException('Not authenticated');
    if (!data?.conversationId)
      throw new WsException('conversationId is required');

    const conversation = await this.conversationsService.findById(
      data.conversationId,
    );
    if (!conversation) {
      throw new WsException('Conversation not found');
    }

    const isParticipant = conversation.participants.some((p) => {
      const pid = (p.userId?._id || p.userId)?.toString();
      return pid === userId;
    });

    if (!isParticipant) {
      throw new WsException(
        'Access denied: you are not a participant in this conversation',
      );
    }

    client.join(`conversation:${data.conversationId}`);

    // Set presence in Redis with 30s expiry
    await this.redisService.set(
      `presence:conversation:${data.conversationId}:${userId}`,
      '1',
      30,
    );

    this.logger.log(
      `User ${userId} joined conversation ${data.conversationId} (Presence set)`,
    );
  }

  @SubscribeMessage('leave-conversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId;
    client.leave(`conversation:${data.conversationId}`);
    if (userId) {
      await this.redisService.del(
        `presence:conversation:${data.conversationId}:${userId}`,
      );
    }
  }

  @SubscribeMessage('heartbeat:conversation')
  async handleConversationHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const userId = client.data.userId;
    if (userId && data.conversationId) {
      await this.redisService.set(
        `presence:conversation:${data.conversationId}:${userId}`,
        '1',
        30,
      );
    }
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('send-message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() createMessageDto: CreateMessageDto,
  ) {
    // ── Archived conversation guard (WebSocket path) ──────────────────────────
    // Mirrors the guard in MessagesService.create() so that the WS path also
    // returns a clear error instead of silently dropping the message.
    if (createMessageDto.conversationId && this.conversationsService) {
      try {
        const conv = await this.conversationsService.findById(
          createMessageDto.conversationId,
        );
        if ((conv as any)?.freelanceStatus === 'archived') {
          const currentParticipant = (conv as any).participants?.find(
            (p: any) =>
              p.userId?._id?.toString() === client.data.userId?.toString() ||
              p.userId?.toString() === client.data.userId?.toString(),
          );
          if (!currentParticipant || currentParticipant.isArchived !== false) {
            throw new WsException(
              'This conversation is archived. Please continue in the Workroom.',
            );
          }
        }
      } catch (err) {
        // Re-throw WsExceptions; swallow transient lookup errors to avoid
        // accidentally blocking valid messages.
        if (err instanceof WsException) throw err;
        this.logger.warn(
          `handleSendMessage: could not check freelanceStatus for ` +
          `conversation ${createMessageDto.conversationId}: ${err?.message}`,
        );
      }
    }
    // ─────────────────────────────────────────────────────────────────────────

    const message = await this.messagesService.create(
      createMessageDto,
      client.data.userId,
    );

    // Convert Mongoose document to plain object so socket serialises correctly
    const messageObj = (message as any).toObject
      ? (message as any).toObject()
      : message;

    await this.broadcastMessage(messageObj);

    let pushType: 'message' | 'reply' | 'forward' | 'pin' = 'message';
    if (messageObj.isForwarded) pushType = 'forward';
    else if (messageObj.replyTo) pushType = 'reply';

    // Carry the plaintext preview through to the push notification builder.
    // It was sent by the client alongside the ciphertext but is NOT persisted in the DB.
    if (createMessageDto.plaintext) {
      messageObj.plaintext = createMessageDto.plaintext;
    }

    // ── Push notification for offline/background users ────────────────────
    setImmediate(() => {
      this.sendMessagePushNotification(
        messageObj,
        client.data.userId,
        pushType,
      ).catch((e) => this.logger.error('Push notification failed:', e));
    });
    // ─────────────────────────────────────────────────────────────────────

    this.logger.log(
      `Message sent in conversation ${createMessageDto.conversationId} by user ${client.data.userId}`,
    );

    return messageObj;
  }

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    try {
      if (!data.conversationId || !client.data.userId) return;

      const conversation = await this.conversationsService.findById(
        data.conversationId,
      );
      if (conversation && (conversation as any).type === 'direct') {
        const otherParticipant = conversation.participants.find((p) => {
          const pid = (p.userId?._id || p.userId)?.toString();
          return pid !== client.data.userId;
        });

        if (otherParticipant) {
          const otherId = (
            otherParticipant.userId?._id || otherParticipant.userId
          )?.toString();
          const isBlocked = await this.usersService.isBlocking(
            otherId,
            client.data.userId,
          );
          if (isBlocked) return;
        }
      }

      client.to(`conversation:${data.conversationId}`).emit('typing:start', {
        userId: client.data.userId,
        conversationId: data.conversationId,
      });
    } catch (error) {
      this.logger.error(`Error in handleTypingStart: ${error.message}`);
    }
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    try {
      if (!data.conversationId || !client.data.userId) return;

      // Stop doesn't need as much verification, but we'll check blockers anyway
      const conversation = await this.conversationsService.findById(
        data.conversationId,
      );
      if (conversation && (conversation as any).type === 'direct') {
        const otherParticipant = conversation.participants.find((p) => {
          const pid = (p.userId?._id || p.userId)?.toString();
          return pid !== client.data.userId;
        });

        if (otherParticipant) {
          const otherId = (
            otherParticipant.userId?._id || otherParticipant.userId
          )?.toString();
          const isBlocked = await this.usersService.isBlocking(
            otherId,
            client.data.userId,
          );
          if (isBlocked) return;
        }
      }

      client.to(`conversation:${data.conversationId}`).emit('typing:stop', {
        userId: client.data.userId,
        conversationId: data.conversationId,
      });
    } catch (error) {
      this.logger.error(`Error in handleTypingStop: ${error.message}`);
    }
  }

  @SubscribeMessage('delete-message')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { messageId: string; mode: 'me' | 'everyone' },
  ) {
    try {
      this.logger.log(
        `Received delete-message: messageId=${data.messageId}, mode=${data.mode}, userId=${client.data.userId}`,
      );
      const userId = client.data.userId;
      if (!userId) {
        this.logger.warn(`No userId in client data for socket ${client.id}`);
        return;
      }
      if (data.mode === 'everyone') {
        const deletedMessage: any =
          await this.messagesService.deleteForEveryone(data.messageId, userId);
        if (deletedMessage) {
          const conversationId = deletedMessage.conversationId?.toString();
          this.logger.log(
            `Deleted for everyone. Broadcasting to conversation:${conversationId}`,
          );
          this.server
            .to(`conversation:${conversationId}`)
            .emit('message:deleted', {
              messageId: data.messageId,
              conversationId,
              mode: 'everyone',
            });

          // Also broadcast to each participant room in case they aren't in conversation room
          try {
            const conversation =
              await this.conversationsService.findById(conversationId);
            if (conversation && conversation.participants) {
              conversation.participants.forEach((p) => {
                const uid = p.userId?._id?.toString() || p.userId?.toString();
                if (uid) {
                  this.server.to(`user_${uid}`).emit('message:deleted', {
                    messageId: data.messageId,
                    conversationId,
                    mode: 'everyone',
                  });
                }
              });
            }
          } catch (e) { }
        }
      } else {
        await this.messagesService.deleteForMe(data.messageId, userId);
        // Notify only this user across all their devices (socket instances)
        this.server.to(`user_${userId}`).emit('message:deleted', {
          messageId: data.messageId,
          mode: 'me',
        });
      }
    } catch (error) {
      this.logger.error(`Error in handleDeleteMessage: ${error.message}`);
    }
  }

  async broadcastMessage(message: any) {
    const convId =
      message.conversationId?._id?.toString() ||
      message.conversationId?.toString();
    if (!convId) {
      this.logger.error(
        'Cannot broadcast message: No conversationId found',
        message,
      );
      return;
    }

    // Collect user IDs for whom this message is deleted (e.g. blockers)
    const deletedForUserIds = new Set<string>();
    if (message.deletedFor && Array.isArray(message.deletedFor)) {
      message.deletedFor.forEach((id: any) => {
        if (!id) return;
        const strId = (id._id || id)?.toString();
        if (strId) deletedForUserIds.add(strId);
      });
    }

    const senderIdStr = (message.senderId?._id || message.senderId)?.toString();
    const targetRooms: string[] = [];

    try {
      const conversation = await this.conversationsService.findById(convId);
      if (conversation && conversation.participants) {
        if (deletedForUserIds.size > 0) {
          // When a message is deleted/blocked for specific recipients:
          // DO NOT emit to the shared conversation room (which would deliver it to blocked users viewing the chat).
          // Emit ONLY to individual user rooms for non-blocked participants.
          conversation.participants.forEach((p) => {
            const uid = (p.userId?._id || p.userId)?.toString();
            if (uid && !deletedForUserIds.has(uid)) {
              targetRooms.push(`user_${uid}`);
            }
          });
        } else {
          // Normal broadcast: emit to conversation room and individual participant rooms
          targetRooms.push(`conversation:${convId}`);
          conversation.participants.forEach((p) => {
            const uid = (p.userId?._id || p.userId)?.toString();
            if (uid && uid !== senderIdStr && uid !== 'me') {
              targetRooms.push(`user_${uid}`);
            }
          });
        }
      }
    } catch (e) {
      this.logger.warn(
        `Could not fetch participants for broadcast: ${e.message}`,
      );
    }

    const uniqueRooms = Array.from(new Set(targetRooms));
    if (uniqueRooms.length === 0) return;

    this.logger.log(
      `Broadcasting message ${message._id} to ${uniqueRooms.length} rooms (blockedRecipients: ${deletedForUserIds.size})`,
    );

    this.server.to(uniqueRooms).emit('new-message', message);
  }

    /** Broadcast a follow/unfollow action to all connected clients. */
    broadcastFollowUpdate(payload: {
      followerId: string;
      followingId: string;
      action: 'follow' | 'unfollow';
    }) {
      this.server.emit('follow-update', payload);
    }

  // ─── Call Signaling ───────────────────────────────────────────────────────

  /**
   * Caller emits this to invite one or more users into a LiveKit room.
   * payload: { recipientIds: string[], roomName: string, conversationType: 'dm'|'group'|'meet', callerName: string, callerAvatar?: string }
   */
  @SubscribeMessage('call:invite')
  handleCallInvite(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      recipientIds: string[];
      roomName: string;
      conversationType: string;
      callerName: string;
      callerAvatar?: string;
    },
  ) {
    const callerId = client.data.userId;
    payload.recipientIds.forEach(async (recipientId) => {
      // Check if recipient has blocked caller
      const isBlocked = await this.usersService.isBlocking(
        recipientId,
        callerId,
      );
      if (isBlocked) {
        this.logger.log(
          `Call invite from ${callerId} to ${recipientId} blocked due to restriction`,
        );
        return;
      }

      this.server.to(`user_${recipientId}`).emit('call:incoming', {
        callerId,
        callerName: payload.callerName,
        callerAvatar: payload.callerAvatar,
        roomName: payload.roomName,
        conversationType: payload.conversationType,
      });

      // ── Push notification for call (works when tab is closed) ──────────
      setImmediate(() => {
        this.notificationsService
          .sendToUser(
            recipientId,
            {
              title: `📞 Incoming call from ${payload.callerName}`,
              body: `${payload.callerName} is calling you`,
              type: 'call',
              callId: payload.roomName,
              conversationType: payload.conversationType,
              callerName: payload.callerName,
              callerId: callerId,
              callerAvatar: payload.callerAvatar,
              icon: payload.callerAvatar || '/Eduprovalogo.svg',
            },
            callerId,
          )
          .catch((e) => this.logger.error('Call push notification failed:', e));
      });
      // ───────────────────────────────────────────────────────────────────
    });
    this.logger.log(
      `Call invite from ${callerId} to ${payload.recipientIds.join(',')} for room ${payload.roomName}`,
    );
  }

  /** Recipient accepts the call — notifies the caller. */
  @SubscribeMessage('call:accepted')
  handleCallAccepted(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callerId: string; roomName: string },
  ) {
    this.server.to(`user_${payload.callerId}`).emit('call:accepted', {
      acceptedBy: client.data.userId,
      roomName: payload.roomName,
    });
  }

  /** Recipient rejects the call — notifies the caller. */
  @SubscribeMessage('call:rejected')
  handleCallRejected(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { callerId: string; roomName: string },
  ) {
    this.server.to(`user_${payload.callerId}`).emit('call:rejected', {
      rejectedBy: client.data.userId,
      roomName: payload.roomName,
    });
  }

    // ─── Doodle Collaboration Events ─────────────────────────────────────────

    /**
     * Create a new doodle message + canvas and broadcast it.
     */
    @SubscribeMessage('doodle:create')
    async handleDoodleCreate(
      @ConnectedSocket() client: Socket,
      @MessageBody()
    data: { conversationId: string; doodleScrollOffset?: number },
    ) {
      const userId = client.data.userId;
      if (!data.conversationId) return;

      try {
        // 1. Create the message with type 'doodle'
        const message = await this.messagesService.create(
          {
            conversationId: data.conversationId,
            type: 'doodle' as any,
            content: '✏️ Doodle',
            doodleScrollOffset: data.doodleScrollOffset,
          },
          userId,
        );

        const messageObj = (message as any).toObject
          ? (message as any).toObject()
          : message;

        // 2. Create the doodle canvas linked to the message
        const canvas = await this.doodleService.createCanvas(
          messageObj._id.toString(),
          data.conversationId,
        );

        // 3. Update message with doodleCanvasId
        const MessageModel = (this.messagesService as any).messageModel;
        if (MessageModel) {
          await MessageModel.findByIdAndUpdate(messageObj._id, {
            $set: { doodleCanvasId: canvas._id },
          });
        }

        messageObj.doodleCanvasId = canvas._id;

        // 4. Broadcast the message (same as a normal message)
        await this.broadcastMessage(messageObj);

        // 5. Send push notification for offline/background users
        setImmediate(() => {
          this.sendMessagePushNotification(messageObj, userId, 'message').catch(
            (e) => this.logger.error('Doodle push notification failed:', e),
          );
        });

        this.logger.log(
          `Doodle canvas ${canvas._id} created for conversation ${data.conversationId}`,
        );

        return { messageId: messageObj._id, canvasId: canvas._id };
      } catch (error) {
        this.logger.error('doodle:create failed:', error);
      }
    }

    /**
     * A user completes a stroke — save it and broadcast to the room.
     */
    @SubscribeMessage('doodle:stroke')
    async handleDoodleStroke(
      @ConnectedSocket() client: Socket,
      @MessageBody()
    data: {
      canvasId: string;
      stroke: {
        strokeId: string;
        points: Array<{ x: number; y: number; pressure?: number }>;
        color: string;
        width: number;
        tool: 'pen' | 'eraser';
      };
    },
    ) {
      const userId = client.data.userId;
      if (!data.canvasId || !data.stroke) return;

      try {
        // Broadcast IMMEDIATELY — don't wait for DB
        const strokePayload = {
          canvasId: data.canvasId,
          stroke: { ...data.stroke, userId },
        };

        // Get the canvas to find its conversationId for room broadcast
        const canvas = await this.doodleService.getCanvas(data.canvasId);
        if (!canvas) return;

        const convId = canvas.conversationId?.toString();
        client
          .to(`conversation:${convId}`)
          .emit('doodle:stroke:broadcast', strokePayload);

        // Also broadcast to user rooms for participants not in the conversation room
        const conversation = await this.conversationsService.findById(convId);
        if (conversation?.participants) {
          conversation.participants.forEach((p: any) => {
            const uid = (p.userId?._id || p.userId)?.toString();
            if (uid && uid !== userId) {
              this.server
                .to(`user_${uid}`)
                .emit('doodle:stroke:broadcast', strokePayload);
            }
          });
        }

        // Save to DB in background
        this.doodleService
          .addStroke(data.canvasId, {
            ...data.stroke,
            userId,
          })
          .catch((e) => this.logger.error('Failed to save stroke:', e));
      } catch (error) {
        this.logger.error('doodle:stroke failed:', error);
      }
    }

    /**
     * A user undoes their last stroke.
     */
    @SubscribeMessage('doodle:undo')
    async handleDoodleUndo(
      @ConnectedSocket() client: Socket,
      @MessageBody() data: { canvasId: string; strokeId: string },
    ) {
      const userId = client.data.userId;
      if (!data.canvasId || !data.strokeId) return;

      try {
        const canvas = await this.doodleService.undoStroke(
          data.canvasId,
          data.strokeId,
          userId,
        );
        const convId = canvas.conversationId?.toString();

        const undoPayload = {
          canvasId: data.canvasId,
          strokeId: data.strokeId,
          userId,
        };
        client
          .to(`conversation:${convId}`)
          .emit('doodle:undo:broadcast', undoPayload);
      } catch (error) {
        this.logger.error('doodle:undo failed:', error);
      }
    }

    /**
     * A user clears all their own strokes from a canvas.
     */
    @SubscribeMessage('doodle:clear')
    async handleDoodleClear(
      @ConnectedSocket() client: Socket,
      @MessageBody() data: { canvasId: string },
    ) {
      const userId = client.data.userId;
      if (!data.canvasId) return;

      try {
        const canvas = await this.doodleService.clearUserStrokes(
          data.canvasId,
          userId,
        );
        const convId = canvas.conversationId?.toString();

        const clearPayload = { canvasId: data.canvasId, userId };
        client
          .to(`conversation:${convId}`)
          .emit('doodle:clear:broadcast', clearPayload);
      } catch (error) {
        this.logger.error('doodle:clear failed:', error);
      }
    }

    /**
     * Live cursor presence — throttled by the client, just relay to room.
     */
    @SubscribeMessage('doodle:cursor')
    handleDoodleCursor(
      @ConnectedSocket() client: Socket,
      @MessageBody()
    data: {
      canvasId: string;
      x: number;
      y: number;
      conversationId: string;
      tool?: string;
      color?: string;
      name?: string;
    },
    ) {
      if (!data.conversationId) return;
      client
        .to(`conversation:${data.conversationId}`)
        .emit('doodle:cursor:broadcast', {
          canvasId: data.canvasId,
          userId: client.data.userId,
          x: data.x,
          y: data.y,
          tool: data.tool,
          color: data.color,
          name: data.name,
        });
    }

  // ─── Push Notification Helpers ────────────────────────────────────────────

  /**
   * Send push notifications to conversation participants who are NOT actively
   * viewing the conversation room. This prevents double-notifying users who
   * already see the message in real time via the socket.
   */
  public async sendMessagePushNotification(
      message: any,
      senderId: string,
      notificationType: 'message' | 'reply' | 'forward' | 'pin' = 'message',
    ): Promise<void> {
    try {
      const convId =
        message.conversationId?._id?.toString() ||
        message.conversationId?.toString();
      if (!convId) return;

      const conversation = await this.conversationsService.findById(convId);
      if (!conversation) return;

      // Robustly identify sender ID
      const actualSenderId = (
        message.senderId?._id ||
        message.senderId ||
        senderId
      )?.toString();

      // Get all participants except sender, muted users, or users who blocked sender
      const recipientPromises = conversation.participants.map(async (p) => {
        const partId = (p.userId?._id || p.userId)?.toString();
        if (!partId) return null;

        const isSender = partId === actualSenderId;
        const isMuted = p.mutedUntil && new Date(p.mutedUntil) > new Date();
        const isDeletedForUser = message.deletedFor?.some(
          (id: any) => (id?._id || id?.id || id)?.toString() === partId,
        );
        const isBlocked = await this.usersService.isBlocking(partId, actualSenderId);

        if (isSender || isMuted || isDeletedForUser || isBlocked) return null;
        return partId;
      });

      const recipientResults = await Promise.all(recipientPromises);
      const recipients = recipientResults.filter(Boolean) as string[];

      if (recipients.length === 0) return;

      // Determine sender display name (fetch if not populated)
      let senderObj = message.senderId;
      const sId = actualSenderId;
      if (
        !senderObj ||
        typeof senderObj === 'string' ||
        senderObj instanceof Types.ObjectId
      ) {
        const senderUser = await this.usersService.findById(sId);
        if (senderUser)
          senderObj = (senderUser as any).toObject
            ? (senderUser as any).toObject()
            : senderUser;
      }

      const senderName =
        senderObj?.firstName && senderObj?.lastName
          ? `${senderObj.firstName} ${senderObj.lastName}`
          : senderObj?.name || senderObj?.username || 'Someone';

      // Build notification body
      let body: string;
      if (message.isEncrypted) {
        // Use the plaintext preview sent by the frontend alongside the ciphertext.
        // The backend never stores it — it's only passed here for the notification body.
        const preview = (message as any).plaintext?.trim();
        body = preview
          ? (preview.length > 100 ? `${preview.substring(0, 97)}...` : preview)
          : '📨 New message';
      } else if (message.type === 'voice') {
        body = '🎙️ Voice message';
      } else if (message.type === 'image') {
        body = '📷 Image';
      } else if (message.type === 'file') {
        body = '📎 File attachment';
      } else if (message.type === 'meeting_invite') {
        body = '📅 Meeting invitation';
      } else {
        // Truncate long message text
        const text = message.content || '';
        body = text.length > 100 ? `${text.substring(0, 97)}...` : text;
      }

      // Filter recipients who are NOT actively in the conversation room
      // (i.e., haven't joined the socket room for this conversation)
      const conversationRoomName = `conversation:${convId}`;

      // Use a more robust way to access adapter rooms
      const adapter =
        (this.server.sockets as any)?.adapter || (this.server as any).adapter;
      const rooms = adapter?.rooms;
      const conversationRoom = rooms?.get
        ? rooms.get(conversationRoomName)
        : rooms?.[conversationRoomName];
      const activeSockets = conversationRoom
        ? Array.from(conversationRoom)
        : [];

      // Get socket instances to map socket IDs to user IDs
      const activeUserIdsInConversation = new Set<string>();
      const socketsMap =
        (this.server.sockets as any)?.sockets || (this.server as any).sockets;

      if (socketsMap) {
        for (const socketId of activeSockets) {
          const sid = socketId as string;
          const socketInstance = socketsMap.get
            ? socketsMap.get(sid)
            : socketsMap[sid];
          if (socketInstance?.data?.userId) {
            activeUserIdsInConversation.add(socketInstance.data.userId);
          }
        }
      }

      // Only push-notify users not actively viewing the conversation
      const offlineRecipients = recipients.filter(
        (uid) => !activeUserIdsInConversation.has(uid?.toString()),
      );

      if (offlineRecipients.length === 0) return;

      this.logger.log(
        `Sending push notifications to ${offlineRecipients.length} offline recipients for conversation ${convId}`,
      );

      await this.notificationsService.sendToUsers(
        offlineRecipients,
        {
          title:
            notificationType === 'reply'
              ? `Reply from ${senderName}`
              : notificationType === 'forward'
                ? `Forwarded match from ${senderName}`
                : notificationType === 'pin'
                  ? `Pinned message by ${senderName}`
                  : senderName,
          body,
          type: 'message' as any,
          chatId: convId,
          entityId: message._id?.toString(),
        },
        actualSenderId,
      );
    } catch (error) {
      this.logger.error('sendMessagePushNotification failed:', error);
    }
  }
  private async checkAccessCached(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    const cacheKey = `ws:access:${conversationId}:${userId}`;
    try {
      const cached = await this.redisService.get(cacheKey);
      if (cached !== null) return cached === '1';

      const conversation =
        await this.conversationsService.findById(conversationId);
      if (!conversation) return false;

      // Verify user is a participant
      const isParticipant = conversation.participants.some(
        (p) => (p.userId?._id || p.userId)?.toString() === userId,
      );
      if (!isParticipant) return false;

      // For direct chats, check if the other user has blocked this user
      if ((conversation as any).type === 'direct') {
        const otherParticipant = conversation.participants.find((p) => {
          const pid = (p.userId?._id || p.userId)?.toString();
          return pid !== userId;
        });

        if (otherParticipant) {
          const otherId = (
            otherParticipant.userId?._id || otherParticipant.userId
          )?.toString();
          const isBlocked = await this.usersService.isBlocking(otherId, userId);
          if (isBlocked) {
            await this.redisService.set(cacheKey, '0', 300); // Cache refusal for 5 mins
            return false;
          }
        }
      }

      await this.redisService.set(cacheKey, '1', 300); // Cache approval for 5 mins
      return true;
    } catch (e) {
      this.logger.error(`Access check failed: ${e.message}`);
      return false;
    }
  }

  @OnEvent('order.accepted')
  handleOrderAccepted(payload: { recipientId: string; orderId: string }) {
    this.server.to(`user_${payload.recipientId}`).emit('freelance:order_update', payload);
  }
}
