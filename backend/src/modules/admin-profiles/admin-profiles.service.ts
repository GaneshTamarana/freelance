import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import {
  AdminProfile,
  AdminProfileDocument,
} from '../../database/schemas/admin-profile.schema.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { UpdateAdminProfileDto } from './dto/admin-profile.dto.js';

@Injectable()
export class AdminProfilesService {
  private readonly logger = new Logger(AdminProfilesService.name);

  constructor(
    @InjectModel(AdminProfile.name)
    private readonly adminProfileModel: Model<AdminProfileDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  private toObjId(id: string): Types.ObjectId | null {
    if (!isValidObjectId(id)) return null;
    return new Types.ObjectId(id);
  }

  /**
   * Returns the admin profile for a given userId, creating one on first access.
   */
  async getOrCreate(
    userId: string,
    defaults?: Partial<AdminProfile>,
  ): Promise<AdminProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new BadRequestException('Invalid user ID');

    const existing = await this.adminProfileModel
      .findOne({ userId: objId } as any)
      .lean();
    if (existing) return existing as AdminProfile;

    const user = await this.userModel.findById(objId).lean();
    const isSuperAdmin =
      defaults?.isSuperAdmin ??
      Boolean(user?.roles?.includes('SUPER_ADMIN'));
    const displayName =
      defaults?.displayName ||
      [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() ||
      'Admin';

    const created = await this.adminProfileModel.create({
      userId: objId,
      displayName,
      avatar: defaults?.avatar || user?.avatar,
      title: defaults?.title || (isSuperAdmin ? 'Super Administrator' : 'Platform Administrator'),
      department: defaults?.department || 'Operations',
      isSuperAdmin,
      permissions: defaults?.permissions || [],
      assignedRegions: defaults?.assignedRegions || [],
      isActive: defaults?.isActive ?? true,
    } as any);

    return created.toObject() as AdminProfile;
  }

  async findByUser(identifier: string) {
    let user: UserDocument | null = null;
    if (isValidObjectId(identifier)) {
      user = await this.userModel.findById(identifier).exec();
    } else {
      user = await this.userModel
        .findOne({ username: identifier.toLowerCase() } as any)
        .exec();
    }
    if (!user) throw new NotFoundException('Admin user not found');

    const profile = await this.adminProfileModel
      .findOne({ userId: user._id } as any)
      .lean();
    if (!profile) throw new NotFoundException('Admin profile not found');

    const userObj = user.toObject ? user.toObject() : JSON.parse(JSON.stringify(user));
    return {
      user: {
        _id: userObj._id,
        id: userObj._id,
        firstName: userObj.firstName,
        lastName: userObj.lastName,
        username: userObj.username,
        avatar: (profile as any).avatar || userObj.avatar,
        roles: userObj.roles || [],
      },
      adminProfile: profile,
    };
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateAdminProfileDto,
  ): Promise<AdminProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new BadRequestException('Invalid user ID');

    const updated = await this.adminProfileModel.findOneAndUpdate(
      { userId: objId } as any,
      {
        $set: {
          ...(dto.displayName !== undefined && { displayName: dto.displayName }),
          ...(dto.avatar !== undefined && { avatar: dto.avatar }),
          ...(dto.title !== undefined && { title: dto.title }),
          ...(dto.department !== undefined && { department: dto.department }),
          ...(dto.permissions !== undefined && { permissions: dto.permissions }),
          ...(dto.assignedRegions !== undefined && { assignedRegions: dto.assignedRegions }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          lastActiveAt: new Date(),
        },
      },
      { new: true, upsert: true },
    );

    if (dto.avatar !== undefined) {
      await this.userModel
        .updateOne({ _id: objId }, { $set: { avatar: dto.avatar } })
        .catch((err) =>
          this.logger.warn(`Failed to sync admin avatar to User: ${err.message}`),
        );
    }

    return updated as any;
  }

  async findAll() {
    return this.adminProfileModel
      .find({})
      .populate('userId', 'firstName lastName username avatar roles isActive')
      .sort({ createdAt: -1 })
      .lean();
  }
}
