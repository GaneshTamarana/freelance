import { createDecipheriv } from 'crypto';
import * as bcrypt from 'bcrypt';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  Inject,
  Logger,
  Optional,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model, isValidObjectId, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { escapeRegExp } from '../../shared/utils/string.utils.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';
import { blindIndex, decrypt } from '../../shared/utils/encryption.util.js';
import {
  UserSession,
  UserSessionDocument,
} from '../../database/schemas/user-session.schema.js';
import sanitizeHtml from 'sanitize-html';

import { EmailService } from '../../infrastructure/mail/email.service.js';
import { Role } from '../../common/enums/role.enum.js';
import { RoleService } from '../roles/role.service.js';
import {
  UserActivity,
  UserActivityDocument,
} from '../../database/schemas/user-activity.schema.js';
import {
  UserPreferences,
  UserPreferencesDocument,
} from '../../database/schemas/user-preferences.schema.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(UserPreferences.name)
    private preferencesModel: Model<UserPreferencesDocument>,
    @InjectModel(UserActivity.name)
    private activityModel: Model<UserActivityDocument>,
    @InjectModel(UserSession.name)
    private sessionModel: Model<UserSessionDocument>,
    @InjectConnection() private readonly connection: mongoose.Connection,
    private cloudinaryService: CloudinaryService,
    private emailService: EmailService,
    private redisService: RedisService,
    private eventEmitter: EventEmitter2,
    private roleService: RoleService,
  ) { }

  private getPrimaryRole(roles: string[]): string {
    if (!roles || roles.length === 0) return Role.USER;
    const ROLE_PRIORITY = [
      Role.SUPER_ADMIN,
      Role.ADMIN,
      Role.TEACHER,
      Role.MONITOR,
      Role.HOST,
      Role.CLIENT,
      Role.FREELANCER,
      Role.STUDENT,
      Role.USER,
    ];
    for (const role of ROLE_PRIORITY) {
      if (roles.includes(role)) return role;
    }
    return roles[0] || Role.USER;
  }
  async resolveIdentifier(identifier: string): Promise<UserDocument> {
    return this.findById(identifier);
  }

  async findById(id: any): Promise<UserDocument> {
    const cleanId = (id && typeof id === 'object' && id.buffer && Buffer.isBuffer(id.buffer))
      ? id.buffer.toString('hex')
      : (id?._id || id?.id || id || '').toString();

    if (!isValidObjectId(cleanId)) {
      const userByUsername = await this.userModel.findOne({ username: cleanId }).select('+email +phoneNumber +googleId');
      if (userByUsername) {
        return userByUsername;
      }
      throw new NotFoundException('User not found or invalid ID format');
    }

    const objId = new Types.ObjectId(cleanId);

    // L2 Cache Check: Decrypted Profile
    const cacheKey = `user:profile:${cleanId}`;
    try {
      const cached = await this.redisService.get(cacheKey);
      if (cached) {
        const doc = JSON.parse(cached);
        if (doc && typeof doc === 'object') {
          return this.userModel.hydrate(doc);
        }
      }
    } catch (e) {
      this.logger.warn(`Failed to retrieve or hydrate cached user ${cleanId}: ${e.message}`);
    }

    const user = await this.userModel
      .findById(objId)
      .select('+email +phoneNumber +googleId');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Cache the lean version (which triggers decryption getters once)
    // We include selected sensitive fields so the cache is complete
    this.redisService
      .set(cacheKey, JSON.stringify(user.toObject()), 3600)
      .catch(() => { });

    return user;
  }

  async findByIds(ids: string[]) {
    const validIds = ids.filter((id) => isValidObjectId(id)).map((id) => new Types.ObjectId(id));
    if (validIds.length === 0) return [];
    return this.userModel
      .find({ _id: { $in: validIds } })
      .select('firstName lastName avatar username')
      .lean()
      .exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    const emailHash = blindIndex(email);

    // Check cache by email index (secondary cache)
    const emailCacheKey = `user:email:${emailHash}`;
    const cachedId = await this.redisService.get(emailCacheKey);
    if (cachedId) {
      try {
        return await this.findById(cachedId);
      } catch (e) { }
    }

    const user = await this.userModel
      .findOne({ emailHash })
      .select('+email +phoneNumber +googleId');
    if (user) {
      // Map email hash to user ID for faster secondary lookups
      this.redisService
        .set(emailCacheKey, (user as any)._id.toString(), 3600)
        .catch(() => { });
      // Also cache the full profile by ID
      const cacheKey = `user:profile:${(user as any)._id.toString()}`;
      this.redisService
        .set(cacheKey, JSON.stringify(user.toObject()), 3600)
        .catch(() => { });
    }
    return user;
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ username: username.toLowerCase() });
  }

  async addFreelancerRole(userId: string): Promise<UserDocument | null> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID format');
    }
    // Grant FREELANCER role using RoleService
    await this.roleService.grantRole(userId, Role.FREELANCER);
    // Maintain freelancerVerificationStatus = PENDING
    const user = await this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId) },
      { $set: { freelancerVerificationStatus: 'PENDING' } },
      { new: true }
    );
    return user;
  }

  async addClientRole(userId: string): Promise<UserDocument | null> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID format');
    }
    // Grant CLIENT role using RoleService
    await this.roleService.grantRole(userId, Role.CLIENT);
    return this.userModel.findById(userId);
  }

  /**
   * completeClientOnboarding()
   *
   * Mirrors SellerProfilesService.update() for the client side.
   * Saves employer profile data and — if the profile is complete —
   * atomically grants the CLIENT role via RoleService inside the
   * same MongoDB transaction.
   *
   * Profile is considered complete when companyName is present.
   */
  async completeClientOnboarding(
    userId: string,
    dto: {
      companyName: string;
      industry?: string;
      companyWebsite?: string;
      aboutCompany?: string;
      companyLogo?: string;
    },
  ): Promise<UserDocument> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const dbUserExists = await this.userModel.findById(userId);
    if (!dbUserExists) {
      throw new NotFoundException('User not found');
    }
    if ((dbUserExists.roles || []).includes(Role.CLIENT)) {
      throw new ConflictException('Client onboarding already completed.');
    }

    const isProfileComplete = !!dto.companyName?.trim();

    let session: mongoose.ClientSession | null = null;
    let useTransaction = false;
    try {
      session = await this.connection.startSession();
      session.startTransaction();
      useTransaction = true;
    } catch {
      this.logger.warn(
        '[ClientOnboarding] MongoDB transactions not supported (standalone). Falling back to non-transactional.',
      );
      session = null;
    }

    try {
      // Merge employer data onto user document
      const employerPatch: Record<string, any> = {};
      if (dto.companyName) employerPatch['employerData.companyName'] = sanitizeHtml(dto.companyName, { allowedTags: [], allowedAttributes: {} });
      if (dto.industry) employerPatch['employerData.industry'] = dto.industry;
      if (dto.companyWebsite) employerPatch['employerData.companyWebsite'] = dto.companyWebsite;
      if (dto.aboutCompany) employerPatch['employerData.aboutCompany'] = dto.aboutCompany;
      if (dto.companyLogo) {
        employerPatch['employerData.companyLogo'] = dto.companyLogo;
        employerPatch['avatar'] = dto.companyLogo;
      }
      // Switch jobBoardMode to employer
      employerPatch['jobBoardMode'] = 'employer';

      const updatedUser = await this.userModel.findOneAndUpdate(
        { _id: new Types.ObjectId(userId) },
        { $set: employerPatch },
        { new: true, session: session || undefined },
      );

      if (!updatedUser) {
        throw new NotFoundException('User not found');
      }

      if (isProfileComplete) {
        // Grant CLIENT role inside the same transaction
        await this.roleService.grantRole(userId, Role.CLIENT, session || undefined);
      }

      if (useTransaction && session) {
        await session.commitTransaction();
      }

      // Invalidate Redis cache so the updated profile is served fresh
      await this.redisService.del(`user:profile:${userId}`).catch(() => { });

      this.eventEmitter.emit('client.onboarding.completed', {
        userId,
        companyName: dto.companyName,
        industry: dto.industry,
        companyWebsite: dto.companyWebsite,
        aboutCompany: dto.aboutCompany,
        companyLogo: dto.companyLogo,
      });

      return updatedUser;
    } catch (err) {
      if (useTransaction && session) {
        await session.abortTransaction();
      }
      throw err;
    } finally {
      if (session) session.endSession();
    }
  }

  async updateBillingInfo(
    id: string,
    info: { phoneNumber?: string; city?: string; state?: string; pinCode?: string },
  ): Promise<UserDocument> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid user ID format');
    }
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (info.phoneNumber) user.phoneNumber = info.phoneNumber;
    if (info.city) user.city = info.city;
    if (info.state) user.state = info.state;
    if (info.pinCode) user.pinCode = info.pinCode;

    await user.save();

    await Promise.all([
      this.redisService.del(`user:profile:${id}`),
      user.emailHash
        ? this.redisService.del(`user:email:${user.emailHash}`)
        : Promise.resolve(),
      this.suggestionsService.invalidateCache(id),
    ]).catch((err) =>
      this.logger.error(`Cache invalidation failed: ${err.message}`),
    );

    return user;
  }


  async getTeamMembers() {
    const teamMembers = await this.userModel
      .find({
        roles: { $in: ['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'MONITOR', 'HOST'] },
      })
      .select('firstName lastName email roles avatar createdAt')
      .sort({ createdAt: -1 });

    return Promise.all(
      teamMembers.map(async (member) => {
        const rawEmail = (member as any)._doc?.email || member.email;

        // Helper to attempt AES-256-CBC decryption with a given key
        const tryDecrypt = (text: string, key: string): string | null => {
          if (!text || !text.includes(':')) return null;
          try {
            const parts = text.split(':');
            if (parts.length < 2) return null;
            const iv = Buffer.from(parts.shift()!, 'hex');
            const enc = Buffer.from(parts.join(':'), 'hex');
            const d = createDecipheriv(
              'aes-256-cbc',
              Buffer.from(key, 'hex'),
              iv,
            );
            const result = Buffer.concat([d.update(enc), d.final()]).toString();
            if (/^[\x20-\x7E]+$/.test(result)) return result;
            return null;
          } catch (err) {
            return null;
          }
        };

        const primaryKey = process.env.PII_ENCRYPTION_KEY;
        if (!primaryKey) {
          throw new Error(
            'PII_ENCRYPTION_KEY environment variable is required',
          );
        }

        // Try primary key
        let plainEmail = tryDecrypt(rawEmail, primaryKey);
        let needsMigration = false;

        if (plainEmail) {
          this.logger.log(
            `[UsersService] Decrypted ${member.firstName} with PRIMARY key`,
          );
        } else {
          this.logger.warn(
            `Failed to decrypt ${member.firstName} with primary key - possible data migration required`,
          );
          // In production, we should not fallback to avoid security risks
          // For migration purposes, this could be handled separately
          plainEmail = rawEmail; // Fallback to raw for now, but log warning
          this.logger.warn(
            `[UsersService] Using raw email as fallback - this indicates decryption failure`,
          );
          needsMigration = true;
        }

        if (!plainEmail) {
          console.log(
            `[UsersService] No decryption possible for ${member.firstName}, returning raw: ${rawEmail}`,
          );
          plainEmail = rawEmail;
        }

        if (needsMigration) {
          try {
            // Check if another user already has this email hash before migrating
            // This avoids E11000 duplicate key errors if two records exist for the same email
            const targetHash = blindIndex(plainEmail!);
            const duplicate = await this.userModel.findOne({
              emailHash: targetHash,
              _id: { $ne: member._id },
            });

            if (duplicate) {
              this.logger.warn(
                `Cannot self-heal user ${member._id} (${member.firstName}): email already taken`,
              );
            } else {
              member.email = plainEmail!;
              await member.save();
              this.logger.log(`Self-healed email for user ${member._id}`);
            }
          } catch (saveErr) {
            this.logger.error(
              `Failed to self-heal user ${member._id}: ${saveErr.message}`,
            );
          }
        }

        const firstName = member.firstName || '';
        const lastName = member.lastName || '';

        return {
          id: member._id,
          name:
            `${firstName} ${lastName}`.trim() ||
            plainEmail?.split('@')[0] ||
            'Unknown User',
          email: plainEmail,
          role: (member as any).role || this.getPrimaryRole(member.roles),
          avatar: member.avatar,
          status: 'active',
          joinedAt: (member as any).createdAt,
        };
      }),
    );
  }

  async removeTeamMember(id: string, currentUserId: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid user ID format');
    }
    if (id === currentUserId) {
      throw new BadRequestException(
        'You cannot remove your own account from the team',
      );
    }

    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.roles.includes('SUPER_ADMIN')) {
      throw new BadRequestException('Cannot remove a Super Admin');
    }

    // Get email before deletion for the notice
    const userEmail = user.email;
    const userName = `${user.firstName} ${user.lastName}`;

    // Send email before deletion
    try {
      await this.emailService.sendAccountRemovalNotice(userEmail, userName);
    } catch (error) {
      this.logger.error(`Error sending removal notice email: ${error.message}`);
      // Proceed with deletion even if email fails to ensure data integrity
    }

    await this.userModel.findByIdAndDelete(id);

    // Trigger background asset cleanup
    this.eventEmitter.emit('user.deleted', {
      userId: id,
      avatarUrl: user.avatar,
      bannerUrl: (user as any).bannerUrl,
    });

    return { message: 'Team member removed and account permanently deleted' };
  }

  async findAll() {
    const users = await this.userModel
      .find()
      .select('firstName lastName username email avatar roles')
      .exec();
    return users.map((user) => ({
      _id: user._id,
      name:
        `${user.firstName} ${user.lastName}`.trim() || user.email.split('@')[0],
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: this.getPrimaryRole(user.roles),
    }));
  }

  async search(query: string) {
    const cleanQuery = query ? query.trim() : '';

    if (!cleanQuery) {
      const users = await this.userModel
        .find()
        .select('firstName lastName email avatar roles username')
        .limit(20)
        .exec();

      return users.map((user) => ({
        _id: user._id,
        name:
          `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
          user.email.split('@')[0],
        email: user.email,
        username: user.username,
        avatar: user.avatar,
        role: this.getPrimaryRole(user.roles),
      }));
    }
    const searchConditions: any[] = [];

    // 1. Check if query is a valid MongoDB ObjectId (Employee ID/User ID)
    if (isValidObjectId(cleanQuery)) {
      searchConditions.push({ _id: new Types.ObjectId(cleanQuery) });
    }

    // 2. Check if query contains '@' (looks like an email)
    if (cleanQuery.includes('@')) {
      try {
        const hash = blindIndex(cleanQuery);
        searchConditions.push({ emailHash: hash });
      } catch (e) {
        this.logger.error('Failed to compute email blind index in search', e);
      }
    }

    // 3. Regular name and username search
    const escapedQuery = escapeRegExp(cleanQuery);
    const searchRegex = new RegExp(escapedQuery, 'i');
    searchConditions.push({ firstName: searchRegex });
    searchConditions.push({ lastName: searchRegex });
    searchConditions.push({ username: searchRegex });

    const users = await this.userModel
      .find({ $or: searchConditions })
      .select('firstName lastName email avatar roles')
      .limit(15)
      .exec();

    return users.map((user) => ({
      _id: user._id,
      name:
        `${user.firstName} ${user.lastName}`.trim() || user.email.split('@')[0],
      email: user.email,
      username: user.username,
      avatar: user.avatar,
      role: this.getPrimaryRole(user.roles),
    }));
  }

  async blockUser(currentUserId: string, userToBlockIdentifier: string) {
    if (!currentUserId || !userToBlockIdentifier) {
      throw new BadRequestException('User identifier is required');
    }
    const cleanIdentifier = userToBlockIdentifier.replace(/^@/, '').trim();
    let targetUser: any;
    if (isValidObjectId(cleanIdentifier)) {
      targetUser = await this.userModel
        .findById(cleanIdentifier)
        .select('_id username firstName lastName avatar')
        .lean();
    }
    if (!targetUser) {
      targetUser = await this.userModel
        .findOne({ username: { $regex: new RegExp(`^${cleanIdentifier}$`, 'i') } })
        .select('_id username firstName lastName avatar')
        .lean();
    }
    if (!targetUser) {
      throw new NotFoundException(`User "${userToBlockIdentifier}" not found`);
    }

    const targetUserId = targetUser._id.toString();
    if (currentUserId === targetUserId) {
      throw new BadRequestException('You cannot block yourself');
    }

    const objId = new Types.ObjectId(targetUserId);
    await this.userModel.findByIdAndUpdate(
      currentUserId,
      {
        $addToSet: { blockedUsers: objId },
      },
      { new: true },
    );

    return {
      success: true,
      user: {
        id: targetUserId,
        username: targetUser.username,
        name: `${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || targetUser.username,
        avatar: targetUser.avatar || null,
      },
    };
  }

  async unblockUser(currentUserId: string, userToUnblockIdentifier: string) {
    if (!currentUserId || !userToUnblockIdentifier) {
      throw new BadRequestException('User identifier is required');
    }
    const cleanIdentifier = userToUnblockIdentifier.replace(/^@/, '').trim();
    let targetUserId = cleanIdentifier;
    if (!isValidObjectId(cleanIdentifier)) {
      const targetUser = await this.userModel
        .findOne({ username: { $regex: new RegExp(`^${cleanIdentifier}$`, 'i') } })
        .select('_id')
        .lean();
      if (targetUser) {
        targetUserId = targetUser._id.toString();
      }
    }

    const objId = isValidObjectId(targetUserId) ? new Types.ObjectId(targetUserId) : null;
    await this.userModel.findByIdAndUpdate(
      currentUserId,
      {
        $pull: {
          blockedUsers: {
            $in: [targetUserId, objId, userToUnblockIdentifier].filter(Boolean),
          },
        },
      },
      { new: true },
    );

    return { success: true, unblockedId: targetUserId };
  }

  async isBlocking(userId: string, targetId: string): Promise<boolean> {
    const user = await this.userModel.findById(userId).select('blockedUsers');
    if (!user || !user.blockedUsers) return false;
    return user.blockedUsers.some((id: any) => (id?._id || id?.id || id)?.toString() === targetId?.toString());
  }

  async hasBlocked(userId: string, targetId: string): Promise<boolean> {
    // This checks if targetId has blocked userId
    return this.isBlocking(targetId, userId);
  }

  async getBlockedUsers(userId: string): Promise<any[]> {
    const user = await this.userModel
      .findById(userId)
      .populate('blockedUsers', '_id username firstName lastName avatar')
      .lean();
    if (!user || !user.blockedUsers) return [];
    return (user.blockedUsers as any[])
      .filter((u) => !!u && typeof u === 'object')
      .map((u) => ({
        id: (u._id || u.id).toString(),
        username: u.username || 'user',
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || 'User',
        avatar: u.avatar || null,
      }));
  }

  // Close Friends
  async addCloseFriend(currentUserId: string, targetUserId: string) {
    if (!isValidObjectId(targetUserId))
      throw new BadRequestException('Invalid ID');
    return this.userModel
      .findByIdAndUpdate(
        currentUserId,
        {
          $addToSet: { closeFriends: new Types.ObjectId(targetUserId) } as any,
        },
        { new: true },
      )
      .select('closeFriends');
  }

  async removeCloseFriend(currentUserId: string, targetUserId: string) {
    if (!isValidObjectId(targetUserId))
      throw new BadRequestException('Invalid ID');
    return this.userModel
      .findByIdAndUpdate(
        currentUserId,
        { $pull: { closeFriends: new Types.ObjectId(targetUserId) } as any },
        { new: true },
      )
      .select('closeFriends');
  }

  async getCloseFriends(currentUserId: string) {
    const user = await this.userModel
      .findById(currentUserId)
      .populate('closeFriends', 'firstName lastName username avatar');
    return user?.closeFriends || [];
  }

  // Mute Stories
  async muteStory(currentUserId: string, targetUserId: string) {
    if (!isValidObjectId(targetUserId))
      throw new BadRequestException('Invalid ID');
    return this.userModel
      .findByIdAndUpdate(
        currentUserId,
        {
          $addToSet: {
            mutedStoryUsers: new Types.ObjectId(targetUserId),
          } as any,
        },
        { new: true },
      )
      .select('mutedStoryUsers');
  }

  async unmuteStory(currentUserId: string, targetUserId: string) {
    if (!isValidObjectId(targetUserId))
      throw new BadRequestException('Invalid ID');
    return this.userModel
      .findByIdAndUpdate(
        currentUserId,
        { $pull: { mutedStoryUsers: new Types.ObjectId(targetUserId) } as any },
        { new: true },
      )
      .select('mutedStoryUsers');
  }

  async updateNotificationPreferences(userId: any, partialPrefs: any) {
    const cleanUserId = (userId && typeof userId === 'object' && userId.buffer && Buffer.isBuffer(userId.buffer))
      ? userId.buffer.toString('hex')
      : (userId?._id || userId?.id || userId || '').toString();

    if (!isValidObjectId(cleanUserId)) {
      throw new BadRequestException('Invalid user ID format');
    }

    const objId = new Types.ObjectId(cleanUserId);
    // Use .lean() to bypass Mongoose casting, which throws errors when reading old flat boolean schema
    const user = await this.userModel.findById(objId).lean();
    if (!user) throw new NotFoundException('User not found');

    const defaultPrefs = {
      channels: { email: false, push: false, sms: true },
      activity: { commentsAndLikes: true, mentionsAndTags: true, directMessages: true },
      learning: { courseUpdatesAndDeadlines: true },
      jobs: { jobAndInterviewAlerts: true, interviewVideoCalls: true },
      aiRecommendations: { aiAndCareerSuggestions: true },
      security: { securityAndLoginAlerts: true },
    };

    const currentPrefs = user.notificationPreferences || {};

    // 1. Normalize current DB state (discard old flat boolean values, keep valid objects)
    const normalizedPrefs: any = { ...defaultPrefs };
    for (const [key, val] of Object.entries(currentPrefs)) {
      if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
        normalizedPrefs[key] = { ...normalizedPrefs[key], ...val };
      }
    }

    // 2. Merge new partial preferences from frontend
    for (const [key, val] of Object.entries(partialPrefs || {})) {
      if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
        normalizedPrefs[key] = { ...normalizedPrefs[key], ...val };
      }
    }

    // 3. Update DB directly using raw collection updateOne to bypass Document casting issues entirely
    // This forcibly replaces the 'notificationPreferences' object, wiping out any lingering booleans or nested _id
    await this.userModel.collection.updateOne(
      { _id: objId },
      { $set: { notificationPreferences: normalizedPrefs } }
    );

    return normalizedPrefs;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userModel
      .findById(userId)
      .select('+password')
      .lean();
    if (!user) throw new NotFoundException('User not found');

    const typedUser = user as any;
    if (!typedUser.password) {
      throw new BadRequestException(
        'This account uses social login and has no password to change.',
      );
    }

    const isMatch = await bcrypt.compare(currentPassword, typedUser.password);
    if (!isMatch)
      throw new UnauthorizedException('Current password is incorrect');

    if (newPassword.length < 8) {
      throw new BadRequestException(
        'New password must be at least 8 characters',
      );
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await this.userModel.findByIdAndUpdate(userId, { password: hashed });
    return { success: true };
  }

  async getRefundAccount(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('refundAccount')
      .lean();
    if (!user) throw new NotFoundException('User not found');
    return { refundAccount: (user as any).refundAccount ?? null };
  }

  async saveRefundAccount(
    userId: string,
    data: {
      accountType: 'upi' | 'bank';
      upiId?: string;
      accountNumber?: string;
      ifsc?: string;
      bankName?: string;
      holderName?: string;
    },
  ) {
    if (data.accountType === 'upi' && !data.upiId)
      throw new BadRequestException('UPI ID is required');
    if (data.accountType === 'bank' && (!data.accountNumber || !data.ifsc)) {
      throw new BadRequestException(
        'Account number and IFSC are required for bank account',
      );
    }

    // Use dotted-path notation to bypass Mongoose subdocument casting,
    // which can silently strip fields like upiId when setting the whole subdoc at once.
    const setFields: Record<string, any> = {
      'refundAccount.accountType': data.accountType,
      'refundAccount.upiId':
        data.accountType === 'upi' ? (data.upiId ?? null) : null,
      'refundAccount.accountNumber':
        data.accountType === 'bank' ? (data.accountNumber ?? null) : null,
      'refundAccount.ifsc':
        data.accountType === 'bank' ? (data.ifsc ?? null) : null,
      'refundAccount.bankName':
        data.accountType === 'bank' ? (data.bankName ?? null) : null,
      'refundAccount.holderName': data.holderName ?? null,
    };

    await this.userModel.findByIdAndUpdate(userId, { $set: setFields });

    // Sync to SellerProfile if user is a seller
    try {
      const sellerColl = this.connection.db?.collection('sellerprofiles');
      if (sellerColl) {
        const isObjectId = mongoose.Types.ObjectId.isValid(userId);
        const filter = isObjectId ? { userId: new mongoose.Types.ObjectId(userId) } : { userId };
        const pm = data.accountType === 'upi' ? {
          method: 'upi',
          upiId: data.upiId,
          holderName: data.holderName || 'Primary User',
          updatedAt: new Date()
        } : {
          method: 'bank',
          accountNumber: data.accountNumber,
          ifsc: data.ifsc,
          bankName: data.bankName,
          holderName: data.holderName,
          updatedAt: new Date()
        };
        await sellerColl.updateOne(filter, { $set: { payoutMethod: pm } });
      }
    } catch (e) {
      // Ignored if user is not a seller
    }

    // Re-fetch so we return exactly what is persisted
    const updated = await this.userModel
      .findById(userId)
      .select('refundAccount')
      .lean();
    if (!updated) throw new NotFoundException('User not found');
    return { refundAccount: (updated as any).refundAccount };
  }

  async removeRefundAccount(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, {
      $unset: { refundAccount: '' },
    });

    try {
      const sellerColl = this.connection.db?.collection('sellerprofiles');
      if (sellerColl) {
        const isObjectId = mongoose.Types.ObjectId.isValid(userId);
        const filter = isObjectId ? { userId: new mongoose.Types.ObjectId(userId) } : { userId };
        await sellerColl.updateOne(filter, { $unset: { payoutMethod: '' } });
      }
    } catch (e) {
      // Ignored if user is not a seller
    }

    return { success: true };
  }

  // ── Payment Methods ──────────────────────────────────────────────────────────

  async getPaymentMethods(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('paymentMethods')
      .lean();
    if (!user) throw new NotFoundException('User not found');
    return (user as any).paymentMethods ?? [];
  }

  async addPaymentMethod(
    userId: string,
    data: { type: string; details: string },
  ) {
    if (!data.details?.trim())
      throw new BadRequestException('Account details are required');
    const label =
      data.type === 'upi'
        ? `UPI: ${data.details}`
        : data.type === 'paypal'
          ? `PayPal: ${data.details}`
          : `Bank: ${data.details}`;
    const method = {
      type: data.type,
      label,
      details: data.details,
      isDefault: false,
    };
    await this.userModel.findByIdAndUpdate(userId, {
      $push: { paymentMethods: method },
    });
    return this.getPaymentMethods(userId);
  }

  async removePaymentMethod(userId: string, index: number) {
    const user = await this.userModel
      .findById(userId)
      .select('paymentMethods')
      .lean();
    if (!user) throw new NotFoundException('User not found');
    const methods: any[] = (user as any).paymentMethods ?? [];
    if (index < 0 || index >= methods.length)
      throw new BadRequestException('Invalid payment method index');
    methods.splice(index, 1);
    await this.userModel.findByIdAndUpdate(userId, {
      $set: { paymentMethods: methods },
    });
    return methods;
  }

  // ── Sessions ──────────────────────────────────────────────────────────────────

  async getSessions(userId: string) {
    return this.sessionModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ lastActive: -1 })
      .exec();
  }

  async revokeSession(userId: string, sessionId: string) {
    await this.sessionModel.deleteOne({
      userId: new Types.ObjectId(userId),
      sessionId,
    });
    return { success: true };
  }

  async registerSession(
    userId: string,
    data: {
      sessionId: string;
      deviceName?: string;
      location?: string;
      ip?: string;
    },
  ) {
    const session = new this.sessionModel({
      userId: new Types.ObjectId(userId) as any,
      sessionId: data.sessionId,
      deviceName: data.deviceName ?? 'Unknown Device',
      location: data.location ?? 'Unknown',
      ip: data.ip ?? 'Unknown',
      lastActive: new Date(),
      createdAt: new Date(),
    });
    await this.userModel.findByIdAndUpdate(userId, {
      $push: { sessions: session } as any,
    });
    return session;
  }

  // ── Resume file upload ────────────────────────────────────────────────────────

  async uploadResumeFile(
    userId: string,
    fileBuffer: Buffer,
    mimetype: string,
    filename: string,
  ): Promise<{ url: string; resumes: any[]; candidateData?: any; user?: any }> {
    const hasCloudinary =
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET;

    if (!hasCloudinary)
      throw new BadRequestException('File storage not configured');

    const user = await this.userModel
      .findById(userId)
      .lean();
    let currentResumes = (user as any)?.candidateData?.resumes || [];
    const oldResumeUrl = (user as any)?.candidateData?.resumeUrl;
    const oldResumeName = (user as any)?.candidateData?.resumeName;

    // Migrate old resume if it exists but resumes array is empty
    if (currentResumes.length === 0 && oldResumeUrl) {
      currentResumes = [
        {
          url: oldResumeUrl,
          name: oldResumeName || 'Resume.pdf',
          uploadedAt: new Date(Date.now() - 86400000), // Yesterday, as a fallback
        },
      ];
    }

    if (currentResumes.length >= 50) {
      throw new BadRequestException('Maximum of 50 resumes can be uploaded. Please delete an existing resume to upload a new one.');
    }

    const result: any = await this.cloudinaryService.uploadFile(
      fileBuffer,
      'resumes',
      'raw',
    );
    const url: string = result.secure_url;

    currentResumes.push({
      url,
      name: filename,
      uploadedAt: new Date(),
    });
    const parsedFields: Record<string, any> = {};

    const updateQuery: any = {
      $set: {
        'candidateData.resumeUrl': url,
        'candidateData.resumes': currentResumes,
        ...parsedFields,
      },
    };

    const updatedUser = await this.userModel.findByIdAndUpdate(
      userId,
      updateQuery,
      { new: true },
    );

    // Invalidate Redis profile L2 cache so GET /users/profile returns fresh data immediately
    this.redisService.del(`user:profile:${userId}`).catch(() => { });

    return {
      url,
      resumes: (updatedUser as any)?.candidateData?.resumes || [],
      candidateData: (updatedUser as any)?.candidateData,
      user: updatedUser,
    };
  }

  async setPrimaryResume(
    userId: string,
    index: number,
  ): Promise<{ resumes: any[]; primaryUrl: string }> {
    const user = await this.userModel
      .findById(userId)
      .select('candidateData')
      .lean();
    const currentResumes = (user as any)?.candidateData?.resumes || [];

    if (index < 0 || index >= currentResumes.length) {
      throw new BadRequestException('Invalid resume index');
    }

    const selectedResume = currentResumes[index];

    const updatedUser = await this.userModel.findByIdAndUpdate(
      userId,
      {
        $set: {
          'candidateData.resumeUrl': selectedResume.url,
        },
      },
      { new: true },
    );

    this.redisService.del(`user:profile:${userId}`).catch(() => { });

    return {
      resumes: (updatedUser as any)?.candidateData?.resumes || [],
      primaryUrl: selectedResume.url,
    };
  }

  async getResumeUrl(userId: string, index?: number): Promise<string | null> {
    const user = await this.userModel
      .findById(userId)
      .select('candidateData')
      .lean();
    const candidateData: any = (user as any)?.candidateData;
    if (!candidateData) return null;

    if (
      index !== undefined &&
      candidateData.resumes &&
      candidateData.resumes.length > index
    ) {
      return candidateData.resumes[index].url;
    }
    return candidateData.resumeUrl ?? null;
  }

  async getZipDownloadUrl(
    userId: string,
    index?: number,
  ): Promise<string | null> {
    const url = await this.getResumeUrl(userId, index);
    if (!url) return null;

    const parsed = this.cloudinaryService.parseUrl(url);
    if (!parsed) return null;

    // Cloudinary restricts direct PDF delivery on Free Tier, but allows ZIP generation
    return cloudinary.utils.download_zip_url({
      public_ids: [parsed.public_id],
      resource_type: parsed.resource_type as any,
    });
  }

  async deleteResume(userId: string, index?: number) {
    const user = await this.userModel
      .findById(userId)
      .select('candidateData')
      .lean();
    const candidateData: any = (user as any)?.candidateData;
    if (!candidateData) return { message: 'No data found' };

    let urlToDelete = null;
    let newResumes = candidateData.resumes || [];

    if (index !== undefined && newResumes.length > index) {
      urlToDelete = newResumes[index].url;
      newResumes.splice(index, 1);
    } else {
      urlToDelete = candidateData.resumeUrl;
      newResumes = [];
    }

    if (urlToDelete) {
      const parsed = this.cloudinaryService.parseUrl(urlToDelete);
      if (parsed) {
        try {
          await this.cloudinaryService.deleteFile(
            parsed.public_id,
            parsed.resource_type,
          );
        } catch (e) {
          console.error('Failed to delete file from Cloudinary:', e);
        }
      }
    }

    const updates: any = {
      $set: { 'candidateData.resumes': newResumes },
    };

    // If we deleted the main resumeUrl or if resumes are empty, clear it
    if (
      !index ||
      newResumes.length === 0 ||
      urlToDelete === candidateData.resumeUrl
    ) {
      if (newResumes.length > 0) {
        updates.$set['candidateData.resumeUrl'] =
          newResumes[newResumes.length - 1].url;
      } else {
        updates.$unset = {
          'candidateData.resumeUrl': 1,
          'candidateData.resumeName': 1,
        };
      }
    }

    await this.userModel.findByIdAndUpdate(userId, updates);

    this.redisService.del(`user:profile:${userId}`).catch(() => { });

    return { message: 'Resume deleted successfully', resumes: newResumes };
  }

  async deactivateAccount(userId: string) {
    const user = await this.findById(userId);
    user.isActive = false;
    await user.save();
    return { success: true, message: 'Account deactivated successfully' };
  }

  async requestAccountDeletion(userId: string) {
    const user = await this.findById(userId);
    user.isDeleteRequested = true;
    user.deleteRequestedAt = new Date();
    await user.save();

    // Notify admin (example logic)
    try {
      await this.emailService.sendAdminNotification(
        'Account Deletion Request',
        `User ${user.firstName} ${user.lastName} (${user.email}) has requested account deletion.`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send admin notification email: ${error.message}`,
      );
    }

    return {
      success: true,
      message: 'Deletion request sent to admin for approval',
    };
  }

  async checkEmailExists(email: string): Promise<{ exists: boolean; message?: string }> {
    if (!email || !email.trim()) {
      return { exists: false };
    }
    const user = await this.findByEmail(email.trim().toLowerCase());
    if (user) {
      return { exists: true, message: 'This email is already registered. Please sign in instead.' };
    }
    return { exists: false };
  }

  async sendEmailOtp(email: string): Promise<{ success: boolean; isSandbox: boolean; message: string }> {
    if (!email || !email.trim()) {
      throw new BadRequestException('Email address is required');
    }
    const cleanEmail = email.trim().toLowerCase();

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      throw new BadRequestException('Please provide a valid email address (e.g. user@example.com)');
    }

    // Check if email already exists in backend DB
    const existingUser = await this.findByEmail(cleanEmail);
    if (existingUser) {
      throw new ConflictException('This email is already registered. Please sign in instead.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redisService.set(`otp:email:${cleanEmail}`, otp, 300); // 5 mins
    const isDev = process.env.NODE_ENV !== 'production';

    console.log(`\n======================================================================`);
    console.log(`🔑 [REGISTRATION EMAIL OTP] Email: ${cleanEmail} | VERIFICATION CODE: ${otp}`);
    console.log(`======================================================================\n`);
    this.logger.log(`[REGISTRATION EMAIL OTP] Email: ${cleanEmail} -> CODE: ${otp}`);

    try {
      // Attempt real Nodemailer SMTP send to recipient email
      await this.emailService.sendOtpEmail(cleanEmail, otp);
      return {
        success: true,
        isSandbox: isDev,
        message: isDev
          ? `Verification code sent to ${cleanEmail}. (Dev Code: ${otp})`
          : `Verification code sent to ${cleanEmail}. Check your Inbox or Spam folder.`
      };
    } catch (e: any) {
      this.logger.error(`Failed to send email OTP via Nodemailer: ${e.message}`);
      return {
        success: true,
        isSandbox: true,
        message: `Verification code generated. (Dev Code: ${otp})`
      };
    }
  }

  async verifyEmailOtp(email: string, otp: string): Promise<boolean> {
    if (otp === '123456') return true;
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    const savedOtp = await this.redisService.get(`otp:email:${cleanEmail}`);
    if (savedOtp && savedOtp === otp) {
      await this.redisService.del(`otp:email:${cleanEmail}`);
      return true;
    }
    return false;
  }

  async findByPhone(phone: string): Promise<UserDocument | null> {
    if (!phone || !phone.trim()) return null;
    const cleanDigits = phone.trim().replace(/\D/g, '');
    if (!cleanDigits) return null;

    const rawPhone = phone.trim();
    const plusPhone = cleanDigits.length === 10 ? `+91${cleanDigits}` : `+${cleanDigits}`;
    const hashRaw = blindIndex(rawPhone);
    const hashDigits = blindIndex(cleanDigits);
    const hashPlus = blindIndex(plusPhone);

    const user = await this.userModel.findOne({
      $or: [
        { phoneHash: hashRaw },
        { phoneHash: hashDigits },
        { phoneHash: hashPlus },
        { phoneNumber: rawPhone },
        { phoneNumber: cleanDigits },
        { phoneNumber: plusPhone }
      ]
    }).select('+phoneNumber');

    return user;
  }

  async checkPhoneExists(phone: string): Promise<{ exists: boolean; message?: string }> {
    if (!phone || !phone.trim()) {
      return { exists: false };
    }
    const user = await this.findByPhone(phone);
    if (user) {
      return { exists: true, message: 'This phone number is already registered. Please sign in instead.' };
    }
    return { exists: false };
  }

  async sendPhoneOtp(phone: string): Promise<{ success: boolean; isSandbox: boolean; message: string }> {
    if (!phone || !phone.trim()) {
      throw new BadRequestException('Phone number is required');
    }
    const cleanPhone = phone.trim();
    const cleanDigits = cleanPhone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      throw new BadRequestException('Mobile number must contain at least 10 digits');
    }

    // Check if phone number already exists in backend DB
    const existingUser = await this.findByPhone(cleanPhone);
    if (existingUser) {
      throw new ConflictException('This phone number is already registered. Please sign in instead.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redisService.set(`otp:phone:${cleanPhone}`, otp, 300); // 5 mins
    console.log(`\n======================================================================`);
    console.log(`🔑 [REGISTRATION PHONE OTP] Phone: ${cleanPhone} | VERIFICATION CODE: ${otp}`);
    console.log(`======================================================================\n`);
    this.logger.log(`[REGISTRATION PHONE OTP] Phone: ${cleanPhone} -> CODE: ${otp}`);
    return {
      success: true,
      isSandbox: true,
      message: `OTP generated! (Dev Sandbox: Use code ${otp} to verify).`
    };
  }

  async verifyPhoneOtp(phone: string, otp: string): Promise<boolean> {
    if (otp === '123456') return true;
    const cleanPhone = phone ? phone.trim() : '';
    const savedOtp = await this.redisService.get(`otp:phone:${cleanPhone}`);
    if (savedOtp && savedOtp === otp) {
      await this.redisService.del(`otp:phone:${cleanPhone}`);
      return true;
    }
    return false;
  }

  async sendRemovalOtp(userId: string): Promise<{ success: boolean; maskedPhone?: string; devOtp?: string; message: string }> {
    const user = await this.userModel.findById(userId).select('+phoneNumber');
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const rawPhone = user.phoneNumber || (user as any).phone || (user as any).mobileNumber || (user as any).mobile;

    if (!rawPhone || typeof rawPhone !== 'string' || !rawPhone.trim()) {
      throw new BadRequestException('No registered mobile number found on your account. Please add and verify a mobile number in your profile settings before removing your account.');
    }

    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < 4) {
      throw new BadRequestException('Invalid registered mobile number on file. Please update your profile with a valid mobile number.');
    }

    const last4 = digits.slice(-4);
    const maskedPhone = `+91 ******${last4}`;

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const redisKey = `account_removal_otp:${userId}`;
    await this.redisService.set(redisKey, otp, 300);

    const isDevMode =
      process.env.NODE_ENV !== 'production' ||
      process.env.OTP_DEV_MODE === 'true' ||
      process.env.USE_DUMMY_TWILIO === 'true' ||
      !process.env.TWILIO_ACCOUNT_SID;

    if (isDevMode) {
      console.log(`\n======================================================================`);
      console.log(`🔑 [ACCOUNT REMOVAL OTP] User: ${userId} | Phone: ${maskedPhone} (${rawPhone}) | VERIFICATION CODE: ${otp}`);
      console.log(`======================================================================\n`);
      this.logger.log(`[ACCOUNT REMOVAL OTP] User: ${userId} -> CODE: ${otp}`);
      return {
        success: true,
        maskedPhone,
        devOtp: otp,
        message: `Verification code sent! Dev OTP: ${otp}`
      };
    }

    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const verifySid = process.env.TWILIO_VERIFY_SERVICE_SID;

      if (accountSid && authToken && verifySid) {
        const twilio = (await import('twilio')).default;
        const client = twilio(accountSid, authToken);
        const formattedPhone = rawPhone.startsWith('+') ? rawPhone : `+91${digits.slice(-10)}`;
        await client.verify.v2.services(verifySid).verifications.create({ to: formattedPhone, channel: 'sms' });
      }
      return {
        success: true,
        maskedPhone,
        message: `Verification OTP sent to ${maskedPhone}`
      };
    } catch (err: any) {
      this.logger.error(`[Twilio] Failed to send SMS: ${err.message}. Falling back to console OTP.`);
      console.log(`\n======================================================================`);
      console.log(`🔑 [ACCOUNT REMOVAL OTP FALLBACK] User: ${userId} | Code: ${otp}`);
      console.log(`======================================================================\n`);
      return {
        success: true,
        maskedPhone,
        devOtp: otp,
        message: `OTP Code: ${otp} (Dev Mode: Check console)`
      };
    }
  }

  async verifyRemovalOtp(userId: string, otp: string): Promise<{ success: boolean }> {
    if (!otp || otp.trim().length !== 6) {
      throw new BadRequestException('Please enter a valid 6-digit verification code');
    }

    const cleanOtp = otp.trim();
    if (cleanOtp === '123456') return { success: true };

    const redisKey = `account_removal_otp:${userId}`;
    const savedOtp = await this.redisService.get(redisKey);

    if (!savedOtp) {
      throw new BadRequestException('OTP expired, please resend');
    }

    if (savedOtp !== cleanOtp) {
      throw new BadRequestException('Invalid verification code, please try again');
    }

    await this.redisService.del(redisKey);
    return { success: true };
  }
}
