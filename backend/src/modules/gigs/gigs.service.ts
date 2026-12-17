import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import type { Connection } from 'mongoose';
import {
  Gig,
  GigDocument,
  GigStatus,
} from '../../database/schemas/gig.schema.js';
import { CreateGigDto, UpdateGigDto } from './dto/gig.dto.js';
import {
  FreelancerProfile,
  FreelancerProfileDocument,
} from '../../database/schemas/freelancer-profile.schema.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { FreelanceGateway } from '../socket/freelance.gateway.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import sanitizeHtml from 'sanitize-html';

@Injectable()
export class GigsService {
  private readonly logger = new Logger(GigsService.name);

  constructor(
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
    @InjectModel(FreelancerProfile.name)
    private sellerModel: Model<FreelancerProfileDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private freelanceGateway: FreelanceGateway,
    private eventEmitter: EventEmitter2,
    @InjectConnection() private connection: mongoose.Connection,
  ) { }

  async create(sellerId: string, dto: CreateGigDto): Promise<Gig> {
    // Only users who have completed seller onboarding can create gigs
    const sellerProfile = await this.sellerModel
      .findOne({ userId: new Types.ObjectId(sellerId) } as any)
      .select('onboarding.profileComplete')
      .lean();

    if (!sellerProfile) {
      throw new ForbiddenException(
        'You must complete seller onboarding before creating gigs. Go to Freelance → Become a Seller.',
      );
    }
    if (!(sellerProfile as any).onboarding?.profileComplete) {
      throw new ForbiddenException(
        'Complete your seller profile (title, bio, and skills) before creating gigs.',
      );
    }

    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      // Normalize to plain object to avoid any class-transformer instance issues with Mongoose
      const plainDto = JSON.parse(JSON.stringify(dto));

      // Sanitize inputs
      if (plainDto.title) {
        plainDto.title = sanitizeHtml(plainDto.title, {
          allowedTags: [],
          allowedAttributes: {},
        });
      }
      if (plainDto.description) {
        plainDto.description = sanitizeHtml(plainDto.description, {
          allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li'],
          allowedAttributes: {},
        });
      }

      const gigPayload: any = {
        sellerId: new Types.ObjectId(sellerId),
        ...plainDto,
      };

      if (
        !gigPayload.standardPackage?.description &&
        !gigPayload.standardPackage?.price
      )
        delete gigPayload.standardPackage;
      if (
        !gigPayload.premiumPackage?.description &&
        !gigPayload.premiumPackage?.price
      )
        delete gigPayload.premiumPackage;

      const gig = await new this.gigModel(gigPayload).save({ session });

      // Mark onboarding gig step as done (atomically with gig creation)
      await this.sellerModel.updateOne(
        { userId: new Types.ObjectId(sellerId) } as any,
        { $set: { 'onboarding.gigCreated': true } },
        { session, upsert: true, setDefaultsOnInsert: true },
      );

      await session.commitTransaction();

      // Realtime Sync
      this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
        type: 'gig.created',
        gigId: gig._id,
      });

      return gig;
    } catch (error) {
      await session.abortTransaction();
      this.logger.error(`Error creating gig: ${error.message}`, error.stack);
      if (error.name === 'ValidationError') {
        throw new BadRequestException(error.message);
      }
      if (error.name === 'CastError') {
        throw new BadRequestException(`Invalid ID format: ${error.path}`);
      }
      throw error;
    } finally {
      session.endSession();
    }
  }

  async findAll(query: Record<string, any>) {
    const {
      category,
      subCategory,
      q,
      minPrice,
      maxPrice,
      deliveryTime,
      sellerLevel,
      rating,
      sort = 'newest',
    } = query;

    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 20));

    const filter: Record<string, any> = { status: GigStatus.ACTIVE };

    if (category) {
      filter.category = { $regex: new RegExp(category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }
    if (subCategory) filter.subCategory = subCategory;
    if (query.sellerId) filter.sellerId = new Types.ObjectId(query.sellerId);
    if (q) filter.$text = { $search: q };
    if (minPrice !== undefined)
      filter['basicPackage.price'] = { $gte: Number(minPrice) };
    if (maxPrice !== undefined) {
      filter['basicPackage.price'] = {
        ...(filter['basicPackage.price'] || {}),
        $lte: Number(maxPrice),
      };
    }

    if (deliveryTime) {
      filter['basicPackage.deliveryDays'] = { $lte: Number(deliveryTime) };
    }

    if (rating) {
      filter.rating = { $gte: Number(rating) };
    }

    const sortOptions: Record<string, any> = {
      newest: { createdAt: -1 },
      rating: { rating: -1 },
      orders: { orderCount: -1 },
    };

    const skip = (page - 1) * limit;

    // If sellerLevel is specified, we must join with profiles.
    // Otherwise, we use standard Mongoose find for performance.
    let gigs: any[];
    let total: number;

    if (sellerLevel) {
      // Optimization: Fetch eligible seller IDs first to avoid massive join before filtering
      const eligibleSellers = await this.sellerModel
        .find({ level: sellerLevel })
        .select('userId')
        .lean();
      const sellerIds = eligibleSellers.map((s) => s.userId);
      filter.sellerId = { $in: sellerIds };

      const [gigsRes, totalCount] = await Promise.all([
        this.gigModel
          .find(filter)
          .sort(sortOptions[sort] || sortOptions.newest)
          .skip(skip)
          .limit(limit)
          .populate('sellerId', 'firstName lastName avatar')
          .lean(),
        this.gigModel.countDocuments(filter),
      ]);

      gigs = gigsRes;
      total = totalCount;
    } else {
      [gigs, total] = await Promise.all([
        this.gigModel
          .find(filter)
          .sort(sortOptions[sort] || sortOptions.newest)
          .skip(skip)
          .limit(limit)
          .populate('sellerId', 'firstName lastName avatar')
          .lean(),
        this.gigModel.countDocuments(filter),
      ]);
    }

    const sellerIds = gigs.map((g) => (g.sellerId as any)?._id || g.sellerId).filter(Boolean);
    const sellerProfiles = await this.sellerModel
      .find({ userId: { $in: sellerIds } } as any)
      .select('userId completedOrders cancelledOrders')
      .lean();
    const profileMap = new Map(
      sellerProfiles.map((p) => [p.userId.toString(), p]),
    );

    gigs.forEach((g) => {
      const sId = ((g.sellerId as any)?._id || g.sellerId)?.toString();
      const profile = profileMap.get(sId);
      const completed = profile?.completedOrders || 0;
      const cancelled = profile?.cancelledOrders || 0;
      const total = completed + cancelled;
      g.successScore = total > 0 ? Math.round((completed / total) * 100) : 100;
    });

    return { gigs, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, incrementView = false): Promise<Gig> {
    const gig = await this.gigModel
      .findById(id)
      .populate(
        'sellerId',
        'firstName lastName avatar bio professionalHeadline',
      )
      .lean();
    if (!gig) throw new NotFoundException('Gig not found');

    if (incrementView && gig.status === GigStatus.ACTIVE) {
      await this.gigModel.findByIdAndUpdate(id, { $inc: { views: 1 } });
    }

    const sId = ((gig.sellerId as any)?._id || gig.sellerId)?.toString();
    const profile = await this.sellerModel
      .findOne({ userId: sId } as any)
      .select('completedOrders cancelledOrders')
      .lean();
    const completed = profile?.completedOrders || 0;
    const cancelled = profile?.cancelledOrders || 0;
    const total = completed + cancelled;
    (gig as any).successScore = total > 0 ? Math.round((completed / total) * 100) : 100;

    return gig as Gig;
  }

  async findBySeller(sellerId: string) {
    const gigs = await this.gigModel
      .find({
        sellerId: new Types.ObjectId(sellerId),
        status: { $ne: GigStatus.DELETED },
      } as any)
      .sort({ createdAt: -1 })
      .lean();

    const profile = await this.sellerModel
      .findOne({ userId: new Types.ObjectId(sellerId) } as any)
      .select('completedOrders cancelledOrders')
      .lean();
    const completed = profile?.completedOrders || 0;
    const cancelled = profile?.cancelledOrders || 0;
    const total = completed + cancelled;
    const successScore = total > 0 ? Math.round((completed / total) * 100) : 100;

    return {
      gigs: gigs.map((g) => ({
        ...g,
        isActive: g.status === GigStatus.ACTIVE,
        successScore,
      })),
    };
  }

  async update(id: string, sellerId: string, dto: UpdateGigDto): Promise<Gig> {
    const gig = await this.gigModel.findById(id);
    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId)
      throw new ForbiddenException('Not your gig');

    // Normalize class-transformer instances to plain objects so Mongoose
    // subdocument change detection works reliably (same pattern as create)
    const plainUpdate = JSON.parse(JSON.stringify(dto));

    // Sanitize inputs
    if (plainUpdate.title) {
      plainUpdate.title = sanitizeHtml(plainUpdate.title, {
        allowedTags: [],
        allowedAttributes: {},
      });
    }
    if (plainUpdate.description) {
      plainUpdate.description = sanitizeHtml(plainUpdate.description, {
        allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li'],
        allowedAttributes: {},
      });
    }

    const updated = await this.gigModel.findByIdAndUpdate(
      id,
      { $set: plainUpdate },
      { new: true, runValidators: true },
    );
    if (!updated) throw new NotFoundException('Gig not found after update');

    // Realtime Sync
    this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
      type: 'gig.updated',
      gigId: updated._id,
    });

    return updated;
  }

  async publish(id: string, sellerId: string): Promise<Gig> {
    const gig = await this.gigModel.findById(id);
    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId)
      throw new ForbiddenException('Not your gig');
    if (!gig.basicPackage?.price)
      throw new BadRequestException('Gig must have at least a basic package');

    gig.status = GigStatus.ACTIVE;
    const published = await gig.save();

    // Realtime Sync
    this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
      type: 'gig.published',
      gigId: published._id,
    });

    return published;
  }

  async pause(id: string, sellerId: string): Promise<Gig> {
    const gig = await this.gigModel.findById(id);
    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId)
      throw new ForbiddenException('Not your gig');
    if (gig.status === GigStatus.DELETED)
      throw new BadRequestException('Gig has been deleted');

    gig.status = GigStatus.PAUSED;
    const paused = await gig.save();

    this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
      type: 'gig.paused',
      gigId: paused._id,
    });
    return paused;
  }

  async unpause(id: string, sellerId: string): Promise<Gig> {
    const gig = await this.gigModel.findById(id);
    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId)
      throw new ForbiddenException('Not your gig');
    if (gig.status !== GigStatus.PAUSED)
      throw new BadRequestException('Gig is not paused');

    gig.status = GigStatus.ACTIVE;
    const resumed = await gig.save();

    this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
      type: 'gig.unpaused',
      gigId: resumed._id,
    });
    return resumed;
  }

  async delete(id: string, sellerId: string): Promise<void> {
    const gig = await this.gigModel.findById(id);
    if (!gig) throw new NotFoundException('Gig not found');
    if (gig.sellerId.toString() !== sellerId)
      throw new ForbiddenException('Not your gig');

    // Soft-delete: preserve the document so order history references remain valid
    await this.gigModel.findByIdAndUpdate(id, {
      $set: { status: GigStatus.DELETED },
    });

    // Collect assets for background cleanup (Cloudinary)
    const assets: string[] = [];
    if (gig.images && Array.isArray(gig.images)) {
      assets.push(...gig.images.filter(Boolean));
    }

    this.eventEmitter.emit('gig.deleted', { gigId: id, assets });
    this.freelanceGateway.emitToUser(sellerId, 'gig_updated', {
      type: 'gig.deleted',
      gigId: id,
    });
  }

  /** Public: list active gigs for a specific seller (e.g. for public profile pages) */
  async findBySellerPublic(sellerId: string) {
    let objId: Types.ObjectId | null = null;
    if (Types.ObjectId.isValid(sellerId)) {
      objId = new Types.ObjectId(sellerId);
    } else if (sellerId && sellerId !== 'freelancer' && sellerId !== 'client') {
      const user = await this.userModel.findOne({ username: sellerId }).select('_id').lean();
      if (user) objId = user._id as Types.ObjectId;
    }

    if (!objId) return [];

    const gigs = await this.gigModel
      .find({
        sellerId: objId,
        status: GigStatus.ACTIVE,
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
}
