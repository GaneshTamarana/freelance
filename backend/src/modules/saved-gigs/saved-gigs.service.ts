import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import {
  Gig,
  GigDocument,
  GigStatus,
} from '../../database/schemas/gig.schema.js';

@Injectable()
export class SavedGigsService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
  ) { }

  async saveGig(userId: string, gigId: string): Promise<{ saved: boolean }> {
    if (!Types.ObjectId.isValid(gigId))
      throw new BadRequestException('Invalid gig ID');
    const gig = await this.gigModel.findById(gigId).lean();
    if (!gig) throw new NotFoundException('Gig not found');

    await this.userModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $addToSet: { savedGigs: new Types.ObjectId(gigId) } },
    );
    return { saved: true };
  }

  async unsaveGig(userId: string, gigId: string): Promise<{ saved: boolean }> {
    if (!Types.ObjectId.isValid(gigId))
      throw new BadRequestException('Invalid gig ID');

    await this.userModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $pull: { savedGigs: new Types.ObjectId(gigId) } },
    );
    return { saved: false };
  }

  async getSavedGigs(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('savedGigs')
      .lean();
    const savedIds = (user as any)?.savedGigs || [];
    if (!savedIds.length) return [];

    const gigs = await this.gigModel
      .find({ _id: { $in: savedIds }, status: GigStatus.ACTIVE })
      .populate('sellerId', 'firstName lastName avatar')
      .lean();

    const gigMap = new Map(gigs.map((g) => [g._id.toString(), g]));
    const idStrings = savedIds.map((id: any) => id.toString());

    // Reverse savedGigs array order so the most recently saved gig appears first
    const sortedGigs = idStrings
      .slice()
      .reverse()
      .map((id: string) => gigMap.get(id))
      .filter(Boolean);

    return sortedGigs;
  }

  async getSavedGigIds(userId: string): Promise<string[]> {
    const user = await this.userModel
      .findById(userId)
      .select('savedGigs')
      .lean();
    if (!user || !(user as any).savedGigs?.length) return [];
    const ids = ((user as any).savedGigs as Types.ObjectId[]).map((id) =>
      id.toString(),
    );
    return Array.from(new Set(ids));
  }
}
