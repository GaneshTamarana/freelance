import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { SellerProfilesService } from '../seller-profiles/seller-profiles.service.js';
import { ClientProfilesService } from '../client-profiles/client-profiles.service.js';
import { AdminProfilesService } from '../admin-profiles/admin-profiles.service.js';
import { FreelancerProfileSummaryDto } from './dto/profile-summary.dto.js';
import { ClientProfileSummaryDto } from '../client-profiles/dto/client-profile.dto.js';

@Injectable()
export class FreelancePublicProfileService {
  constructor(
    private readonly usersService: UsersService,
    private readonly sellerProfilesService: SellerProfilesService,
    private readonly clientProfilesService: ClientProfilesService,
    private readonly adminProfilesService: AdminProfilesService,
  ) {}

  async getFreelancerProfile(identifier: string): Promise<FreelancerProfileSummaryDto> {
    const user = await this.usersService.resolveIdentifier(identifier);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userIdStr = user._id.toString();

    const sellerProfileResult = await this.sellerProfilesService
      .findByUser(userIdStr)
      .catch(() => null);
    const socialCounts = { followers: 0, following: 0 };

    const sellerProfile = sellerProfileResult ? { ...sellerProfileResult, portfolio: [] } : null;

    const userObj = user.toObject ? user.toObject() : JSON.parse(JSON.stringify(user));
    
    // Mask sensitive fields according to privacy settings
    const privacy = userObj.privacySettings || {};
    if (!privacy.showEmail) userObj.email = 'Private';
    if (!privacy.showPhone) userObj.phoneNumber = 'Private';
    if (!privacy.showDob) userObj.dob = undefined;
    if (!privacy.showLocation) {
      userObj.location = undefined;
      userObj.city = undefined;
      userObj.state = undefined;
    }

    const avatar = sellerProfileResult?.avatar || userObj.avatar;
    const bannerUrl = sellerProfileResult?.bannerUrl || userObj.bannerUrl;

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
        bio: userObj.bio,
        location: userObj.location,
        roles: userObj.roles || [],
        freelancerVerificationStatus: userObj.freelancerVerificationStatus,
      },
      sellerProfile,
      socialCounts,
    };
  }

  async getClientProfile(identifier: string): Promise<ClientProfileSummaryDto> {
    const publicProfile = await this.clientProfilesService.getClientPublicProfile(identifier);
    publicProfile.socialCounts = { followers: 0, following: 0 };

    return publicProfile;
  }

  async getAdminProfile(identifier: string) {
    return this.adminProfilesService.findByUser(identifier);
  }
}
