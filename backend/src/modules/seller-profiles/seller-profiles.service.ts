import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  FreelancerProfile,
  FreelancerProfileDocument,
} from '../../database/schemas/freelancer-profile.schema.js';
import {
  FreelanceReview,
  FreelanceReviewDocument,
} from '../../database/schemas/freelance-review.schema.js';
import { Gig, GigDocument } from '../../database/schemas/gig.schema.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
} from '../../database/schemas/freelance-order.schema.js';
import {
  SupportTicket,
  SupportTicketDocument,
} from '../support-tickets/schemas/support-ticket.schema.js';
import sanitizeHtml from 'sanitize-html';
import { Role } from '../../common/enums/role.enum.js';
import { RoleService } from '../roles/role.service.js';

@Injectable()
export class SellerProfilesService {
  private readonly logger = new Logger(SellerProfilesService.name);

  constructor(
    @InjectModel(FreelancerProfile.name)
    private sellerModel: Model<FreelancerProfileDocument>,
    @InjectModel(FreelanceReview.name)
    private reviewModel: Model<FreelanceReviewDocument>,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
    @InjectModel(SupportTicket.name)
    private ticketModel: Model<SupportTicketDocument>,
    private eventEmitter: EventEmitter2,
    private roleService: RoleService,
  ) { }

  private toObjId(id: any) {
    if (!id) return null;
    const cleanId = (typeof id === 'object' && id.buffer && Buffer.isBuffer(id.buffer))
      ? id.buffer.toString('hex')
      : (id?._id || id?.id || id || '').toString();
    if (!Types.ObjectId.isValid(cleanId)) return null;
    return new Types.ObjectId(cleanId);
  }

  private hydrateProfileIdentity(profile: any): any {
    if (!profile) return null;
    const customAvatar = profile.avatar || (profile.userId as any)?.avatar;
    const customBanner = profile.bannerUrl || (profile.userId as any)?.bannerUrl;

    if (profile.userId && typeof profile.userId === 'object') {
      profile.userId.avatar = customAvatar;
      profile.userId.bannerUrl = customBanner;
      profile.privacySettings = profile.userId.privacySettings || profile.privacySettings;
    }
    profile.avatar = customAvatar;
    profile.bannerUrl = customBanner;
    return profile;
  }

  /** Mask sensitive payout fields so account numbers never leave in plain text */
  private maskPayoutMethod(profile: any): any {
    if (!profile?.payoutMethod) return profile;
    const pm = profile.payoutMethod;
    return {
      ...profile,
      payoutMethod: {
        ...pm,
        accountNumber: pm.accountNumber
          ? `••••${String(pm.accountNumber).slice(-4)}`
          : undefined,
        // upiId is not particularly sensitive but keep it as-is (address only)
      },
    };
  }

  async getOrCreate(userId: string): Promise<FreelancerProfile> {
    const objId = this.toObjId(userId);
    const existing = await this.sellerModel
      .findOne({ userId: objId } as any)
      .lean();
    if (existing) return existing as FreelancerProfile;

    // First time — create empty profile document only
    const profile = await this.sellerModel.create({ userId: objId } as any);
    return profile as any;
  }

  async findByUser(userId: string): Promise<FreelancerProfile> {
    let objId = this.toObjId(userId);
    if (!objId && userId && userId !== 'freelancer' && userId !== 'client') {
      const userDoc = await this.userModel.findOne({ username: userId }).select('_id').lean();
      if (userDoc) {
        objId = userDoc._id as Types.ObjectId;
      }
    }
    if (!objId) throw new NotFoundException('Invalid user ID');

    const profile = await this.sellerModel
      .findOne({ userId: objId } as any)
      .populate(
        'userId',
        'firstName lastName avatar email professionalHeadline roles',
      )
      .lean();
    if (!profile) throw new NotFoundException('Seller profile not found');

    // Gate public access: a seller profile is only visible when the user has completed
    // seller onboarding (onboarding.profileComplete = true). Users who started but never
    // finished onboarding should not have an accessible public profile.
    const onboardingComplete = !!(profile as any)?.onboarding?.profileComplete;
    const populatedUser = (profile as any).userId;
    const userRoles: string[] = (populatedUser?.roles || []).map((r: string) => r.toLowerCase());
    const hasFreelancerRole = userRoles.includes('freelancer') || userRoles.includes('seller');

    if (!onboardingComplete || !hasFreelancerRole) {
      throw new NotFoundException('Seller profile not found');
    }

    const userDoc = await this.userModel.findById(objId, 'privacySettings').lean();
    const privacy = (userDoc as any)?.privacySettings || {};
    if (privacy.showPortfolio === false) {
      profile.portfolio = [];
    }

    const completed = profile.completedOrders || 0;
    const cancelled = profile.cancelledOrders || 0;
    const total = completed + cancelled;
    (profile as any).successScore = total > 0 ? Math.round((completed / total) * 100) : 100;

    return this.maskPayoutMethod(this.hydrateProfileIdentity(profile)) as FreelancerProfile;
  }

  async getSellerGigs(userId: string) {
    let objId = this.toObjId(userId);
    if (!objId && userId && userId !== 'freelancer' && userId !== 'client') {
      const userDoc = await this.userModel.findOne({ username: userId }).select('_id').lean();
      if (userDoc) {
        objId = userDoc._id as Types.ObjectId;
      }
    }
    if (!objId) return [];

    const gigs = await this.gigModel
      .find({
        sellerId: objId,
        status: 'active',
      } as any)
      .sort({ orderCount: -1, createdAt: -1 })
      .lean();

    const profile = await this.sellerModel
      .findOne({ userId: objId } as any)
      .select('completedOrders cancelledOrders')
      .lean();
    const completed = profile?.completedOrders || 0;
    const cancelled = profile?.cancelledOrders || 0;
    const total = completed + cancelled;
    const successScore = total > 0 ? Math.round((completed / total) * 100) : 100;

    gigs.forEach((g) => {
      (g as any).successScore = successScore;
    });

    return gigs;
  }

  private async hydrateProfilePrices(profiles: any[]): Promise<any[]> {
    return Promise.all(
      profiles.map(async (profile) => {
        const hydrated = this.hydrateProfileIdentity(profile);
        if (!hydrated) return null;

        let price = hydrated.startingPrice;
        if (!price) {
          const sellerUserId = hydrated.userId?._id || hydrated.userId;
          if (sellerUserId) {
            const cheapestGig = await this.gigModel
              .findOne({ sellerId: this.toObjId(sellerUserId.toString()), status: 'active' } as any)
              .sort({ price: 1 })
              .select('price basicPackage.price')
              .lean();
            if (cheapestGig) {
              price = (cheapestGig as any).price || (cheapestGig as any).basicPackage?.price;
            }
          }
        }
        hydrated.startingPrice = price || 8500;
        return hydrated;
      })
    );
  }

  async getRecommendedSellers(limit: number = 3) {
    const list = await this.sellerModel
      .find({ 'onboarding.profileComplete': true } as any)
      .select('-payoutMethod')
      .populate('userId', 'firstName lastName avatar professionalHeadline freelancerVerificationStatus')
      .sort({ avgRating: -1, completedOrders: -1 })
      .limit(limit)
      .lean();
    return this.hydrateProfilePrices(list);
  }

  async getTopRatedSellers(limit: number = 8) {
    // Step 1: Fetch explicitly top_rated sellers first
    const topRated = await this.sellerModel
      .find({ level: 'top_rated', 'onboarding.profileComplete': true } as any)
      .select('-payoutMethod')
      .populate('userId', 'firstName lastName username avatar professionalHeadline freelancerVerificationStatus')
      .sort({ avgRating: -1, reviewCount: -1, completedOrders: -1 })
      .limit(limit)
      .lean();

    if (topRated.length >= limit) {
      return this.hydrateProfilePrices(topRated);
    }

    // Step 2: Backfill from best available sellers (profile complete, any level)
    const existingIds = topRated.map((s: any) => s._id);

    const backfillQuery: any = {
      _id: { $nin: existingIds },
      'onboarding.profileComplete': true,
    };

    const backfill = await this.sellerModel
      .find(backfillQuery)
      .select('-payoutMethod')
      .populate('userId', 'firstName lastName username avatar professionalHeadline freelancerVerificationStatus')
      .sort({ avgRating: -1, reviewCount: -1, completedOrders: -1 })
      .limit(limit - topRated.length)
      .lean();

    const combined = [...topRated, ...backfill];
    return this.hydrateProfilePrices(combined);
  }

  async saveSeller(currentUserId: string, sellerId: string): Promise<{ saved: boolean }> {
    const userObjId = this.toObjId(currentUserId);
    if (!userObjId) throw new BadRequestException('Invalid user ID');

    const sellerObjId = this.toObjId(sellerId);
    if (!sellerObjId) throw new BadRequestException('Invalid seller ID');

    const sellerDoc = await this.sellerModel.findOne({
      $or: [{ _id: sellerObjId }, { userId: sellerObjId }]
    } as any).lean();

    const idsToAdd: Types.ObjectId[] = [sellerObjId];
    if (sellerDoc) {
      if (sellerDoc._id) idsToAdd.push(sellerDoc._id as any);
      if (sellerDoc.userId) idsToAdd.push(sellerDoc.userId as any);
    }

    await this.userModel.updateOne(
      { _id: userObjId } as any,
      { $addToSet: { savedSellers: { $each: idsToAdd } } } as any
    );
    return { saved: true };
  }

  async unsaveSeller(currentUserId: string, sellerId: string): Promise<{ saved: boolean }> {
    const userObjId = this.toObjId(currentUserId);
    if (!userObjId) throw new BadRequestException('Invalid user ID');

    const sellerObjId = this.toObjId(sellerId);
    if (!sellerObjId) throw new BadRequestException('Invalid seller ID');

    const sellerDoc = await this.sellerModel.findOne({
      $or: [{ _id: sellerObjId }, { userId: sellerObjId }]
    } as any).lean();

    const idsToRemove: Types.ObjectId[] = [sellerObjId];
    if (sellerDoc) {
      if (sellerDoc._id) idsToRemove.push(sellerDoc._id as any);
      if (sellerDoc.userId) idsToRemove.push(sellerDoc.userId as any);
    }

    await this.userModel.updateOne(
      { _id: userObjId } as any,
      { $pull: { savedSellers: { $in: idsToRemove } } } as any
    );
    return { saved: false };
  }

  async getSavedSellerIds(currentUserId: string): Promise<string[]> {
    const user = await this.userModel.findById(this.toObjId(currentUserId)).select('savedSellers').lean();
    const ids = (user?.savedSellers || []).map(id => id.toString());
    return Array.from(new Set(ids));
  }

  async getSavedSellers(currentUserId: string): Promise<FreelancerProfile[]> {
    const user = await this.userModel.findById(this.toObjId(currentUserId)).select('savedSellers').lean();
    const savedIds = (user as any)?.savedSellers || [];
    if (!savedIds.length) return [];

    const savedObjIds = savedIds.map((id: any) => this.toObjId(id.toString())).filter(Boolean);
    const profiles = await this.sellerModel
      .find({ $or: [{ userId: { $in: savedObjIds } }, { _id: { $in: savedObjIds } }] } as any)
      .populate('userId', 'firstName lastName name avatar email location bio')
      .lean();

    const profileMap = new Map<string, any>();
    for (const p of profiles) {
      const uId = (p.userId as any)?._id?.toString() || p.userId?.toString();
      const sId = p._id.toString();
      if (uId) profileMap.set(uId, p);
      if (sId) profileMap.set(sId, p);
    }

    const idStrings = savedIds.map((id: any) => id.toString());
    const orderedProfiles: any[] = [];
    const addedIds = new Set<string>();

    for (const idStr of idStrings.slice().reverse()) {
      const p = profileMap.get(idStr);
      if (p && !addedIds.has(p._id.toString())) {
        addedIds.add(p._id.toString());
        orderedProfiles.push(p);
      }
    }

    return this.hydrateProfilePrices(orderedProfiles);
  }

  /**
   * profileComplete = title + description + at least 1 skill.
   * Portfolio is tracked separately (onboarding step 2) and is NOT a hard gate
   * for profile completion — sellers should be able to create gigs without it.
   */
  private isProfileComplete(profile: any): boolean {
    return !!(
      profile?.professionalTitle?.trim() &&
      profile?.description?.trim() &&
      profile?.skills?.length > 0
    );
  }

  async update(
    userId: string,
    dto: {
      avatar?: string;
      bannerUrl?: string;
      professionalTitle?: string;
      description?: string;
      skills?: string[];
      languages?: string[];
      isAvailable?: boolean;
      availabilityStatus?: string;
      payoutMethod?: any;
      certifications?: any[];
      experience?: any[];
      experienceYears?: number;
      companies?: string[];
      freelanceSettings?: any;
      visibilityPrefs?: any;
      timezone?: string;
      introVideo?: string;
      introVideoLink?: string;
      introVideoCaption?: string;
      education?: any[];
    },
  ): Promise<FreelancerProfile> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    let session: any = null;
    let useTransaction = false;
    try {
      session = await this.sellerModel.db.startSession();
      session.startTransaction();
      useTransaction = true;
    } catch (e) {
      this.logger.warn('MongoDB transactions not supported (standalone instance). Falling back to non-transactional execution.');
      session = null;
    }

    try {
      // For nested objects, merge with existing values rather than overwriting
      const query = this.sellerModel.findOne({ userId: this.toObjId(userId) } as any);
      if (session) {
        query.session(session);
      }
      const existingProfile = await query.lean();
      const setPayload: any = { ...dto };

      if (setPayload.professionalTitle) {
        setPayload.professionalTitle = sanitizeHtml(
          setPayload.professionalTitle,
          { allowedTags: [], allowedAttributes: {} },
        );
      }
      if (setPayload.description) {
        setPayload.description = sanitizeHtml(setPayload.description, {
          allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li'],
          allowedAttributes: {},
        });
      }

      const mergeNested = (field: string) => {
        if ((dto as any)[field]) {
          setPayload[field] = {
            ...((existingProfile as any)?.[field] ?? {}),
            ...(dto as any)[field],
          };
        }
      };

      [
        'visibilityPrefs',
        'freelanceSettings',
      ].forEach(mergeNested);

      const profile = (await this.sellerModel.findOneAndUpdate(
        { userId: this.toObjId(userId) } as any,
        { $set: setPayload },
        { new: true, upsert: true, session: session || undefined },
      )) as any;

      // Keep User.avatar in sync with seller avatar
      if (dto.avatar !== undefined) {
        await this.userModel.updateOne(
          { _id: this.toObjId(userId) },
          { $set: { avatar: dto.avatar } },
          { session: session || undefined },
        ).catch((err) => {
          this.logger.warn(`Failed to sync seller avatar to User document: ${err.message}`);
        });
      }

      const alreadyComplete = !!existingProfile?.onboarding?.profileComplete;
      if (!alreadyComplete && this.isProfileComplete(profile)) {
        await this.sellerModel.updateOne(
          { userId: this.toObjId(userId) } as any,
          { $set: { 'onboarding.profileComplete': true } } as any,
          { session: session || undefined },
        );

        // Promote user to FREELANCER role using RoleService inside transaction
        await this.roleService.grantRole(userId, Role.FREELANCER, session);

        // Set freelancerVerificationStatus to PENDING on User document
        await this.userModel.updateOne(
          { _id: this.toObjId(userId) },
          { $set: { freelancerVerificationStatus: 'PENDING' } },
          { session: session || undefined },
        );

        profile.onboarding = { ...profile.onboarding, profileComplete: true };
      }

      if (useTransaction && session) {
        await session.commitTransaction();
      }
      return profile;
    } catch (err: any) {
      if (useTransaction && session) {
        await session.abortTransaction();
      }
      throw err;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  }

  async addPortfolioItem(userId: string, item: any): Promise<FreelancerProfile> {
    return (await this.sellerModel.findOneAndUpdate(
      { userId: this.toObjId(userId) } as any,
      { $push: { portfolio: item } },
      { new: true, upsert: true },
    )) as any;
  }

  async updatePortfolioItem(
    userId: string,
    itemId: string,
    updates: any,
  ): Promise<FreelancerProfile> {
    const objId = this.toObjId(userId);
    if (!objId || !Types.ObjectId.isValid(itemId))
      throw new NotFoundException('Invalid items');

    const updated = (await this.sellerModel.findOneAndUpdate(
      { userId: objId } as any,
      {
        $set: {
          'portfolio.$[elem]': { _id: new Types.ObjectId(itemId), ...updates },
        },
      },
      {
        arrayFilters: [{ 'elem._id': new Types.ObjectId(itemId) }],
        new: true,
      },
    )) as any;
    if (!updated) throw new NotFoundException('Portfolio item not found');
    return updated;
  }

  async removePortfolioItem(
    userId: string,
    itemId: string,
  ): Promise<FreelancerProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new NotFoundException('Invalid user ID');

    // Reject completely invalid IDs (undefined, empty, etc.) without hitting MongoDB
    if (!itemId || itemId === 'undefined') {
      return (await this.sellerModel.findOne({ userId: objId } as any)) as any;
    }

    // For legacy items whose _id is a plain string (not a valid ObjectId),
    // pull by matching the raw string value stored in the subdocument.
    if (!Types.ObjectId.isValid(itemId)) {
      return (await this.sellerModel.findOneAndUpdate(
        { userId: objId } as any,
        { $pull: { portfolio: { _id: itemId } as any } },
        { new: true },
      )) as any;
    }

    return (await this.sellerModel.findOneAndUpdate(
      { userId: objId } as any,
      { $pull: { portfolio: { _id: new Types.ObjectId(itemId) } } },
      { new: true },
    )) as any;
  }

  async addReview(dto: {
    orderId: string;
    gigId?: string;
    reviewerId: string;
    revieweeId: string;
    rating: number;
    comment: string;
    reviewType: 'client_to_freelancer' | 'freelancer_to_client';
  }): Promise<FreelanceReview> {
    // SECURITY: IDOR Check — Verify order existence and participant identity
    const order = await this.orderModel.findById(dto.orderId).lean();
    if (!order) throw new NotFoundException('Order not found');

    if (dto.reviewType === 'client_to_freelancer') {
      if (order.clientId.toString() !== dto.reviewerId) {
        throw new ForbiddenException(
          'Only the client who placed this order can review the freelancer.',
        );
      }
      if (order.freelancerId.toString() !== dto.revieweeId) {
        throw new BadRequestException(
          'Reviewee does not match the freelancer on this order.',
        );
      }
    } else {
      if (order.freelancerId.toString() !== dto.reviewerId) {
        throw new ForbiddenException(
          'Only the freelancer on this order can review the client.',
        );
      }
      if (order.clientId.toString() !== dto.revieweeId) {
        throw new BadRequestException(
          'Reviewee does not match the client on this order.',
        );
      }
    }

    // SECURITY: Status Check — Only completed orders can be reviewed
    if (order.status !== 'completed' && order.status !== 'released') {
      throw new BadRequestException(
        'Reviews can only be left for completed or released orders.',
      );
    }

    // Check for duplicate review
    const existingReview = await this.reviewModel.findOne({
      orderId: dto.orderId,
      reviewerId: dto.reviewerId,
    } as any);
    if (existingReview)
      throw new BadRequestException(
        'You have already left a review for this order.',
      );

    const review = await this.reviewModel.create(dto as any);

    // If reviewing a freelancer, update their avg rating using aggregation (race-condition safe)
    if (dto.reviewType === 'client_to_freelancer') {
      const [stats] = await (this.reviewModel as any).aggregate([
        {
          $match: {
            revieweeId: this.toObjId(dto.revieweeId),
            reviewType: 'client_to_freelancer',
          },
        },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (stats) {
        await this.sellerModel.updateOne(
          { userId: this.toObjId(dto.revieweeId) } as any,
          {
            avgRating: parseFloat(stats.avg.toFixed(2)),
            reviewCount: stats.count,
          },
          { upsert: true },
        );
      }
    }

    return review as any;
  }

  async getReviews(freelancerId: string) {
    return this.reviewModel
      .find({
        revieweeId: this.toObjId(freelancerId),
        reviewType: 'client_to_freelancer',
      } as any)
      .populate('reviewerId', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getOnboardingStatus(userId: string) {
    const profile = await this.sellerModel
      .findOne({ userId: this.toObjId(userId) } as any)
      .lean();
    return {
      onboarding: profile?.onboarding || {
        profileComplete: false,
        gigCreated: false,
        firstOrderCompleted: false,
      },
      hasPortfolio: ((profile as any)?.portfolio?.length ?? 0) > 0,
      hasPayoutMethod: !!(profile as any)?.payoutMethod?.method,
      level: profile?.level || 'new_seller',
      totalEarnings: profile?.totalEarnings || 0,
      completedOrders: profile?.completedOrders || 0,
      freelanceSettings: (profile as any)?.freelanceSettings || {
        marketplaceActivated: false,
      },
    };
  }

  async savePayoutMethod(
    userId: string,
    dto: {
      method: 'upi' | 'bank';
      upiId?: string;
      accountNumber?: string;
      ifsc?: string;
      holderName?: string;
    },
  ): Promise<FreelancerProfile> {
    // Explicitly exclude Razorpay IDs — changing the payout method invalidates
    // the stored Contact/FundAccount, so the next withdrawal will create fresh ones.
    const payoutMethod = {
      ...dto,
      updatedAt: new Date(),
      razorpayContactId: undefined,
      razorpayFundAccountId: undefined,
    };
    const profile = (await this.sellerModel.findOneAndUpdate(
      { userId: this.toObjId(userId) } as any,
      { $set: { payoutMethod } } as any,
      { new: true, upsert: true },
    )) as any;
    return this.maskPayoutMethod(
      profile?.toObject ? profile.toObject() : profile,
    ) as FreelancerProfile;
  }

  /** Returns the stored Razorpay Contact + FundAccount IDs for the seller, if any. */
  async getRazorpayIds(
    userId: string,
  ): Promise<{ razorpayContactId?: string; razorpayFundAccountId?: string }> {
    const profile = await this.sellerModel
      .findOne({ userId: this.toObjId(userId) } as any)
      .select('payoutMethod')
      .lean();
    return {
      razorpayContactId: (profile as any)?.payoutMethod?.razorpayContactId,
      razorpayFundAccountId: (profile as any)?.payoutMethod
        ?.razorpayFundAccountId,
    };
  }

  /** Persists Razorpay Contact + FundAccount IDs after first-time creation. */
  async saveRazorpayIds(
    userId: string,
    razorpayContactId: string,
    razorpayFundAccountId: string,
  ): Promise<void> {
    await this.sellerModel.findOneAndUpdate(
      { userId: this.toObjId(userId) } as any,
      {
        $set: {
          'payoutMethod.razorpayContactId': razorpayContactId,
          'payoutMethod.razorpayFundAccountId': razorpayFundAccountId,
        },
      } as any,
    );
  }

  async clearPayoutMethod(userId: string): Promise<{ message: string }> {
    await this.sellerModel.findOneAndUpdate(
      { userId: this.toObjId(userId) } as any,
      { $unset: { payoutMethod: '' } } as any,
    );
    return { message: 'Payout method removed successfully' };
  }

  async deleteProfile(userId: string): Promise<any> {
    const objId = this.toObjId(userId);
    if (!objId) throw new BadRequestException('Invalid user ID');

    // 1. Check for active seller orders (PENDING, IN_PROGRESS, DELIVERED, DISPUTED)
    const activeOrders = await this.orderModel.countDocuments({
      sellerId: objId,
      status: { $in: ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'DISPUTED'] },
    } as any);

    if (activeOrders > 0) {
      throw new BadRequestException(
        'Cannot delete seller profile with active orders. Please complete or resolve your active orders first.',
      );
    }

    // 2. Delete all gigs created by this seller
    await this.gigModel.deleteMany({ sellerId: objId } as any);

    // 3. Delete the seller profile document
    await this.sellerModel.deleteOne({ userId: objId } as any);

    // 4. Remove FREELANCER and SELLER roles from the User document
    await this.userModel.updateOne(
      { _id: objId } as any,
      {
        $pull: {
          roles: { $in: ['FREELANCER', 'SELLER', 'freelancer', 'seller'] },
        },
      } as any,
    );

    return {
      success: true,
      message: 'Seller profile and freelancer role deleted successfully',
    };
  }

  async requestDeletion(userId: string, reason?: string): Promise<any> {
    const objId = this.toObjId(userId);
    if (!objId) throw new BadRequestException('Invalid user ID');

    const seller = await this.sellerModel.findOne({ userId: objId } as any);
    if (!seller) throw new NotFoundException('Seller profile not found');

    // 1. Audit active seller orders (PENDING, IN_PROGRESS, DELIVERED, DISPUTED)
    const activeOrders = await this.orderModel.countDocuments({
      sellerId: objId,
      status: { $in: ['PENDING', 'IN_PROGRESS', 'DELIVERED', 'DISPUTED'] },
    } as any);

    // 2. Mark deletion request on seller profile
    await this.sellerModel.updateOne(
      { userId: objId } as any,
      {
        $set: {
          deletionRequested: true,
          deletionRequestedAt: new Date(),
          deletionReason: reason || 'Seller initiated profile deletion request',
        },
      },
    );

    // 3. Create escalated support/compliance ticket for Admin & Monitor dashboard
    if (this.ticketModel) {
      const ticket = new this.ticketModel({
        userId: objId,
        category: 'SELLER_PROFILE_DELETION',
        type: 'chat',
        status: 'open',
        message: `[SELLER PROFILE DELETION REQUEST]
User ID: ${userId}
Reason: ${reason || 'Not specified by seller'}
Active Orders Count: ${activeOrders}
Audit Checklist Required:
1. Verify pending escrows & active contract deliverables (${activeOrders} active orders found)
2. Verify available seller wallet balances / pending payouts
3. Approve and finalize profile decommissioning upon verification.`,
        history: [
          {
            status: 'open',
            note: 'Escalation ticket generated for seller profile deletion & escrow audit.',
            changedBy: objId,
            at: new Date(),
          },
        ],
      });
      await ticket.save();
    }

    // 4. Emit event for real-time admin monitoring
    this.eventEmitter.emit('seller.deletion_requested', {
      userId: userId,
      reason: reason,
      activeOrders,
    });

    return {
      success: true,
      deletionRequested: true,
      activeOrders,
      message:
        'Your deletion request has been escalated to the Admin & Monitor team. Pending escrows, active orders, and balance settlements will be audited before final approval.',
    };
  }

  /** ───────────────────────────────── SCHEDULED TASKS ───────────────────────────────── */

  async evaluateSellerLevelUps() {
    // Find all sellers whose level is NOT 'top_rated'
    const sellers = await this.sellerModel
      .find({ level: { $ne: 'top_rated' } } as any)
      .lean();

    for (const seller of sellers) {
      let newLevel = seller.level || 'new_seller';

      const orders = seller.completedOrders || 0;
      const rating = seller.avgRating || 0;

      if (orders >= 50 && rating >= 4.7) {
        newLevel = 'top_rated';
      } else if (orders >= 20 && rating >= 4.5) {
        newLevel = 'level_2';
      } else if (orders >= 10) {
        newLevel = 'level_1';
      }

      if (newLevel !== seller.level) {
        await this.sellerModel.updateOne(
          { _id: seller._id },
          { $set: { level: newLevel } },
        );

        this.eventEmitter.emit('seller.level_up', {
          freelancerId: seller.userId.toString(),
          level: newLevel,
        });
      }
    }
  }
}
