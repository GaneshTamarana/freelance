import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import {
  FreelanceReview,
  FreelanceReviewDocument,
} from '../../database/schemas/freelance-review.schema.js';
import {
  FreelanceOrder,
  FreelanceOrderDocument,
  FreelanceOrderStatus,
} from '../../database/schemas/freelance-order.schema.js';
import {
  FreelancerProfile,
  FreelancerProfileDocument,
} from '../../database/schemas/freelancer-profile.schema.js';
import { Gig, GigDocument } from '../../database/schemas/gig.schema.js';
import { CreateReviewDto } from './dto/review.dto.js';

@Injectable()
export class FreelanceReviewsService {
  constructor(
    @InjectModel(FreelanceReview.name)
    private reviewModel: Model<FreelanceReviewDocument>,
    @InjectModel(FreelanceOrder.name)
    private orderModel: Model<FreelanceOrderDocument>,
    @InjectModel(FreelancerProfile.name)
    private profileModel: Model<FreelancerProfileDocument>,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
  ) {}

  /** Submit a review — one per order per reviewType */
  async submit(reviewerId: string, dto: CreateReviewDto) {
    const order = await this.orderModel.findById(dto.orderId);
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== FreelanceOrderStatus.COMPLETED) {
      throw new BadRequestException(
        'Reviews can only be submitted for completed orders',
      );
    }

    const clientId = order.clientId.toString();
    const freelancerId = order.freelancerId.toString();

    // Validate who is reviewing whom
    if (dto.reviewType === 'client_to_freelancer' && clientId !== reviewerId) {
      throw new ForbiddenException(
        'Only the client can submit this review type',
      );
    }
    if (
      dto.reviewType === 'freelancer_to_client' &&
      freelancerId !== reviewerId
    ) {
      throw new ForbiddenException(
        'Only the freelancer can submit this review type',
      );
    }

    const revieweeId =
      dto.reviewType === 'client_to_freelancer' ? freelancerId : clientId;

    // Check for duplicate
    const existing = await this.reviewModel.findOne({
      orderId: new Types.ObjectId(dto.orderId),
      reviewType: dto.reviewType,
    } as any);
    if (existing)
      throw new ConflictException('Review already submitted for this order');

    const review = await this.reviewModel.create({
      orderId: new Types.ObjectId(dto.orderId),
      contractId: order.contractId ?? undefined,
      gigId: order.gigId
        ? new Types.ObjectId(order.gigId.toString())
        : undefined,
      reviewerId: new Types.ObjectId(reviewerId),
      revieweeId: new Types.ObjectId(revieweeId),
      rating: dto.rating,
      comment: dto.comment,
      reviewType: dto.reviewType,
    } as any);

    // Update stats atomically
    await this.updateRevieweeStats(
      revieweeId,
      dto.rating,
      dto.reviewType,
      order.gigId?.toString(),
    );

    return review;
  }

  /** Calculate and update average rating for the user or gig using DB aggregation (race-condition safe) */
  private async updateRevieweeStats(
    revieweeId: string,
    _newRating: number,
    type: string,
    gigId?: string,
  ) {
    if (type === 'client_to_freelancer') {
      // Compute avg + count in a single aggregation — no JS-side race
      const [sellerStats] = await (this.reviewModel as any).aggregate([
        {
          $match: {
            revieweeId: new Types.ObjectId(revieweeId),
            reviewType: 'client_to_freelancer',
          },
        },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);

      if (sellerStats) {
        await this.profileModel.findOneAndUpdate(
          { userId: new Types.ObjectId(revieweeId) } as any,
          {
            $set: {
              avgRating: parseFloat(sellerStats.avg.toFixed(2)),
              reviewCount: sellerStats.count,
            },
          },
        );
      }

      if (gigId) {
        const [gigStats] = await (this.reviewModel as any).aggregate([
          {
            $match: {
              gigId: new Types.ObjectId(gigId),
              reviewType: 'client_to_freelancer',
            },
          },
          {
            $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } },
          },
        ]);

        if (gigStats) {
          await this.gigModel.findByIdAndUpdate(gigId, {
            $set: {
              rating: parseFloat(gigStats.avg.toFixed(2)),
              reviewCount: gigStats.count,
            },
          });
        }
      }
    }
  }

  /** Get all reviews for a specific user (as reviewee) */
  async getForUser(userId: string, page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 50);
    const skip = (Math.max(1, page) - 1) * safeLimit;

    let resolvedUserId = userId;
    if (userId && !Types.ObjectId.isValid(userId)) {
      try {
        const userModel = this.reviewModel.db.model('User');
        const user = (await userModel.findOne({ username: userId }).select('_id').lean()) as any;
        if (user) {
          resolvedUserId = (user._id as Types.ObjectId).toString();
        }
      } catch {}
    }

    const reviews = await this.reviewModel
      .find({ revieweeId: new Types.ObjectId(resolvedUserId) } as any)
      .populate('reviewerId', 'firstName lastName avatar')
      .populate('orderId', 'projectTitle orderId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean();

    if (!reviews || reviews.length === 0) return [];

    try {
      const clientProfileModel = this.reviewModel.db.model('ClientProfile');
      const reviewerUserIds = reviews
        .map((r: any) => r.reviewerId?._id || r.reviewerId)
        .filter(Boolean);

      const clientProfiles = await clientProfileModel
        .find({ userId: { $in: reviewerUserIds } })
        .select('userId companyName contactPerson companyLogo')
        .lean();

      const clientProfileMap = new Map<string, any>();
      for (const cp of (clientProfiles as any[])) {
        if (cp.userId) {
          clientProfileMap.set(cp.userId.toString(), cp);
        }
      }

      return reviews.map((rev: any) => {
        const uId = rev.reviewerId?._id?.toString() || rev.reviewerId?.toString();
        const cp = uId ? clientProfileMap.get(uId) : null;
        return {
          ...rev,
          clientProfile: cp || null,
        };
      });
    } catch {
      return reviews;
    }
  }

  /** Get reviews for a specific order */
  async getForOrder(orderId: string) {
    return this.reviewModel
      .find({ orderId: new Types.ObjectId(orderId) } as any)
      .populate('reviewerId', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .lean();
  }

  /** Get all reviews for a specific gig */
  async getForGig(gigId: string) {
    return this.reviewModel
      .find({
        gigId: new Types.ObjectId(gigId),
        reviewType: 'client_to_freelancer',
      } as any)
      .populate('reviewerId', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .lean();
  }

  /** Check if the current user has reviewed this order */
  async hasReviewed(reviewerId: string, orderId: string, reviewType: string) {
    const existing = await this.reviewModel.findOne({
      orderId: new Types.ObjectId(orderId),
      reviewerId: new Types.ObjectId(reviewerId),
      reviewType,
    } as any);
    return { hasReviewed: !!existing };
  }
}
