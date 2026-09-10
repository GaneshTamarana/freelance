import {
  Injectable,
  NotFoundException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import {
  ClientProfile,
  ClientProfileDocument,
} from '../../database/schemas/client-profile.schema.js';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { FreelanceProjectsService } from '../freelance-projects/freelance-projects.service.js';
import {
  ClientProfileSummaryDto,
  UpdateClientProfileDto,
} from './dto/client-profile.dto.js';

@Injectable()
export class ClientProfilesService implements OnModuleInit {
  private readonly logger = new Logger(ClientProfilesService.name);

  constructor(
    @InjectModel(ClientProfile.name)
    private readonly clientProfileModel: Model<ClientProfileDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly projectsService: FreelanceProjectsService,
  ) {}

  async onModuleInit() {
    try {
      const clientUsers = await this.userModel
        .find({ $or: [{ roles: 'CLIENT' }, { roles: 'client' }, { employerData: { $exists: true } }] })
        .lean();

      for (const u of clientUsers) {
        const existing = await this.clientProfileModel.findOne({ userId: u._id }).lean();
        if (!existing) {
          const emp = (u as any).employerData || {};
          await this.clientProfileModel.create({
            userId: u._id,
            companyName: emp.companyName || `${u.firstName || 'Client'}'s Company`,
            companyWebsite: emp.companyWebsite || '',
            companyLogo: emp.companyLogo || u.avatar || '',
            industry: emp.industry || 'General',
            aboutCompany: emp.aboutCompany || '',
            isVerifiedEmployer: emp.isVerifiedEmployer ?? false,
            employerVerificationStatus: emp.employerVerificationStatus || 'UNVERIFIED',
            onboarding: { profileComplete: true },
          });
        }
      }
    } catch (err: any) {
      this.logger.warn(`Startup client profile migration skipped: ${err?.message || err}`);
    }
  }

  private toObjId(id: string): Types.ObjectId | null {
    if (!isValidObjectId(id)) return null;
    return new Types.ObjectId(id);
  }

  /**
   * Returns the client profile for a given userId, creating an empty
   * document on first access (upsert pattern matching SellerProfilesService).
   */
  async getOrCreate(userId: string): Promise<ClientProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new NotFoundException('Invalid user ID');

    const existing = await this.clientProfileModel
      .findOne({ userId: objId } as any)
      .lean();
    if (existing) return existing as ClientProfile;

    const created = await this.clientProfileModel.create({ userId: objId } as any);
    return created as any;
  }

  /**
   * Returns the authenticated client's own profile (with stats).
   */
  async getMyClientProfile(userId: string) {
    const profile = await this.getOrCreate(userId);
    const stats = await this.projectsService
      .getClientStats(userId)
      .catch(() => null);

    return { clientProfile: profile, clientStats: stats };
  }

  /**
   * Updates the authenticated client's profile.
   * Only client-specific fields are accepted — no identity or seller fields.
   */
  async updateMyClientProfile(
    userId: string,
    dto: UpdateClientProfileDto,
  ): Promise<ClientProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new NotFoundException('Invalid user ID');

    const updated = await this.clientProfileModel.findOneAndUpdate(
      { userId: objId } as any,
      {
        $set: {
          ...(dto.companyName !== undefined && { companyName: dto.companyName }),
          ...(dto.companyWebsite !== undefined && { companyWebsite: dto.companyWebsite }),
          ...(dto.companyLogo !== undefined && { companyLogo: dto.companyLogo }),
          ...(dto.industry !== undefined && { industry: dto.industry }),
          ...(dto.aboutCompany !== undefined && { aboutCompany: dto.aboutCompany }),
          ...(dto.gstin !== undefined && { gstin: dto.gstin }),
          ...(dto.pan !== undefined && { pan: dto.pan }),
          ...(dto.billingAddress !== undefined && { billingAddress: dto.billingAddress }),
          ...(dto.savedPayment !== undefined && { savedPayment: dto.savedPayment }),
          ...(dto.location !== undefined && { location: dto.location }),
          ...(dto.timezone !== undefined && { timezone: dto.timezone }),
          ...(dto.contactPerson !== undefined && { contactPerson: dto.contactPerson }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.workingHoursStart !== undefined && { workingHoursStart: dto.workingHoursStart }),
          ...(dto.workingHoursEnd !== undefined && { workingHoursEnd: dto.workingHoursEnd }),
          ...(dto.workingDays !== undefined && { workingDays: dto.workingDays }),
          ...(dto.communicationMethods !== undefined && { communicationMethods: dto.communicationMethods }),
          ...(dto.meetingAvailability !== undefined && { meetingAvailability: dto.meetingAvailability }),
          ...(dto.contractType !== undefined && { contractType: dto.contractType }),
          ...(dto.preferredResponseTime !== undefined && { preferredResponseTime: dto.preferredResponseTime }),
          ...(dto.whyFreelancersLove !== undefined && { whyFreelancersLove: dto.whyFreelancersLove }),
          ...(dto.preferredFreelancerLevel !== undefined && { preferredFreelancerLevel: dto.preferredFreelancerLevel }),
          ...(dto.budgetRange !== undefined && { budgetRange: dto.budgetRange }),
          ...(dto.preferredSkills !== undefined && { preferredSkills: dto.preferredSkills }),
          ...(dto.profileVisibility !== undefined && { profileVisibility: dto.profileVisibility }),
          ...(dto.portfolioVisibility !== undefined && { portfolioVisibility: dto.portfolioVisibility }),
          ...(dto.showEmail !== undefined && { showEmail: dto.showEmail }),
          ...(dto.showPhone !== undefined && { showPhone: dto.showPhone }),
          ...(dto.showOnline !== undefined && { showOnline: dto.showOnline }),
          ...(dto.socialLinks !== undefined && { socialLinks: dto.socialLinks }),
          ...(dto.privacySettings !== undefined && { privacySettings: dto.privacySettings }),
          ...(dto.blockedUsers !== undefined && { blockedUsers: dto.blockedUsers }),
        },
      },
      { new: true, upsert: true },
    );

    // Keep User.avatar and employerData in sync with client companyLogo and companyName
    const userUpdate: Record<string, any> = {};
    if (dto.companyLogo !== undefined) {
      userUpdate['avatar'] = dto.companyLogo;
      userUpdate['employerData.companyLogo'] = dto.companyLogo;
    }
    if (dto.companyName !== undefined) {
      userUpdate['employerData.companyName'] = dto.companyName;
    }
    if (Object.keys(userUpdate).length > 0) {
      await this.userModel.updateOne({ _id: objId }, { $set: userUpdate }).catch((err) => {
        this.logger.warn(`Failed to sync client profile changes to User document: ${err.message}`);
      });
    }

    return updated as any;
  }

  /**
   * Public view of a client profile — resolves by userId or username.
   * Only called by FreelancePublicProfileModule for the public profile API.
   */
  async getClientPublicProfile(
    identifier: string,
  ): Promise<ClientProfileSummaryDto> {
    // Resolve the user by userId or username
    const user = await this.resolveUser(identifier);
    if (!user) throw new NotFoundException('User not found');

    const userId = user._id.toString();
    const userObj = user.toObject ? user.toObject() : JSON.parse(JSON.stringify(user));

    const [clientProfile, clientStats] = await Promise.all([
      this.clientProfileModel
        .findOne({ userId: user._id } as any)
        .lean()
        .catch(() => null),
      this.projectsService.getClientStats(userId).catch(() => null),
    ]);

    const avatar = (clientProfile as any)?.companyLogo || userObj.avatar;
    const bannerUrl = (clientProfile as any)?.bannerUrl || userObj.bannerUrl;

    return {
      user: {
        _id: userObj._id,
        id: userObj._id,
        firstName: userObj.firstName,
        lastName: userObj.lastName,
        username: userObj.username,
        avatar,
        bannerUrl,
        professionalHeadline: userObj.professionalHeadline,
        location: userObj.location,
        roles: userObj.roles || [],
        privacySettings: userObj.privacySettings || {},
      },
      clientProfile: clientProfile as any,
      clientStats,
      socialCounts: { followers: 0, following: 0 }, // merged by FreelancePublicProfileModule
    };
  }

  /**
   * Onboarding status for the authenticated client.
   */
  async getOnboardingStatus(
    userId: string,
  ): Promise<{ profileComplete: boolean }> {
    const profile = await this.clientProfileModel
      .findOne({ userId: this.toObjId(userId) } as any)
      .lean();
    return {
      profileComplete: (profile as any)?.onboarding?.profileComplete ?? false,
    };
  }

  /**
   * Called by ClientProfilesController when completing onboarding.
   * Migrates employer data from User.employerData → ClientProfile (Phase 2 preparation).
   */
  async completeClientOnboarding(
    userId: string,
    data: {
      companyName: string;
      industry?: string;
      companyWebsite?: string;
      aboutCompany?: string;
      companyLogo?: string;
    },
  ): Promise<ClientProfile> {
    const objId = this.toObjId(userId);
    if (!objId) throw new NotFoundException('Invalid user ID');

    const updated = await this.clientProfileModel.findOneAndUpdate(
      { userId: objId } as any,
      {
        $set: {
          companyName: data.companyName,
          ...(data.industry && { industry: data.industry }),
          ...(data.companyWebsite && { companyWebsite: data.companyWebsite }),
          ...(data.aboutCompany && { aboutCompany: data.aboutCompany }),
          ...(data.companyLogo && { companyLogo: data.companyLogo }),
          'onboarding.profileComplete': true,
        },
      },
      { new: true, upsert: true },
    );

    return updated as any;
  }

  private async resolveUser(
    identifier: string,
  ): Promise<UserDocument | null> {
    if (isValidObjectId(identifier)) {
      return this.userModel.findById(identifier).exec();
    }
    return this.userModel
      .findOne({ username: identifier.toLowerCase() } as any)
      .exec();
  }
}
