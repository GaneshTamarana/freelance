import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
  Req,
  Post,
  Delete,
  Param,
  Put,
  Query,
  Res,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { UsersService } from './users.service.js';
import { MainProfileService } from '../main-profile/main-profile.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly mainProfileService: MainProfileService,
  ) { }

  @Get('profile')
  async getProfile(@Req() req) {
    return this.mainProfileService.getMyProfile(req.user.userId);
  }

  @Get('me/roles')
  async getMyRoles(@Req() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    if (!userId) return [];
    const user = await this.usersService.findById(userId);
    return user?.roles || ((user as any)?.role ? [(user as any).role] : []);
  }

  /**
   * PATCH /users/me/client-onboarding
   *
   * Single entry point for completing client onboarding.
   * Saves employer profile data and atomically grants the CLIENT role
   * inside a MongoDB transaction — mirroring the freelancer onboarding flow.
   */
  @Patch('me/client-onboarding')
  async completeClientOnboarding(
    @Req() req,
    @Body()
    body: {
      companyName: string;
      industry?: string;
      companyWebsite?: string;
      aboutCompany?: string;
      companyLogo?: string;
    },
  ) {
    if (!body.companyName?.trim()) {
      throw new BadRequestException('companyName is required');
    }
    return this.usersService.completeClientOnboarding(req.user.userId, body);
  }


  // ── Static "me/*" routes MUST come before the dynamic :id wildcard ──

  @Get('me/notification-preferences')
  async getNotificationPreferences(@Req() req) {
    const user = await this.usersService.findById(req.user.userId);
    return user?.notificationPreferences || {};
  }

  @Patch('me/notification-preferences')
  async updateNotificationPreferences(@Req() req, @Body() body: any) {
    return this.usersService.updateNotificationPreferences(req.user.userId, body);
  }

  @Patch('change-password')
  async changePassword(
    @Req() req,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    return this.usersService.changePassword(
      req.user.userId,
      body.currentPassword,
      body.newPassword,
    );
  }

  // Refund Account (client-side UPI/bank for dispute refunds)
  @Get('me/refund-account')
  getRefundAccount(@Req() req) {
    return this.usersService.getRefundAccount(req.user.userId);
  }

  @Patch('me/refund-account')
  saveRefundAccount(@Req() req, @Body() body: any) {
    return this.usersService.saveRefundAccount(req.user.userId, body);
  }

  @Delete('me/refund-account')
  removeRefundAccount(@Req() req) {
    return this.usersService.removeRefundAccount(req.user.userId);
  }

  // ── Payment Methods ──────────────────────────────────────────────────────────

  @Get('payment-methods')
  getPaymentMethods(@Req() req) {
    return this.usersService.getPaymentMethods(req.user.userId);
  }

  @Post('payment-methods')
  addPaymentMethod(
    @Req() req,
    @Body() body: { type: string; details: string },
  ) {
    return this.usersService.addPaymentMethod(req.user.userId, body);
  }

  @Delete('payment-methods/:index')
  removePaymentMethod(@Req() req, @Param('index') index: string) {
    return this.usersService.removePaymentMethod(
      req.user.userId,
      parseInt(index, 10),
    );
  }

  // ── Sessions ──────────────────────────────────────────────────────────────────

  @Get('sessions')
  getSessions(@Req() req) {
    return this.usersService.getSessions(req.user.userId);
  }

  @Delete('sessions/:sessionId')
  revokeSession(@Req() req, @Param('sessionId') sessionId: string) {
    return this.usersService.revokeSession(req.user.userId, sessionId);
  }

  @Get('search')
  @SkipThrottle()
  async search(@Query('q') query: string) {
    return this.usersService.search(query);
  }

  @Get('blocked')
  async getBlockedUsers(@Req() req) {
    const userId = req.user?.userId || req.user?.id || req.user?._id || req.user?.sub;
    return this.usersService.getBlockedUsers(userId);
  }

  @Public()
  @Post('check-email')
  async checkEmail(@Body() body: { email: string }) {
    return this.usersService.checkEmailExists(body.email);
  }

  @Public()
  @Post('me/send-email-otp')
  async sendEmailOtp(@Body() body: { email: string }) {
    return this.usersService.sendEmailOtp(body.email);
  }

  @Public()
  @Post('me/verify-email-otp')
  async verifyEmailOtp(@Body() body: { email: string; otp: string }) {
    const success = await this.usersService.verifyEmailOtp(body.email, body.otp);
    if (!success) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    return { success };
  }

  @Public()
  @Post('check-phone')
  async checkPhone(@Body() body: { phone: string }) {
    return this.usersService.checkPhoneExists(body.phone);
  }

  @Public()
  @Post('me/send-phone-otp')
  async sendPhoneOtp(@Body() body: { phone: string }) {
    return this.usersService.sendPhoneOtp(body.phone);
  }

  @Public()
  @Post('me/verify-phone-otp')
  async verifyPhoneOtp(@Body() body: { phone: string; otp: string }) {
    const success = await this.usersService.verifyPhoneOtp(body.phone, body.otp);
    if (!success) {
      throw new BadRequestException('Invalid or expired OTP');
    }
    return { success };
  }

  @Throttle({ short: { limit: 5, ttl: 60000 } })
  @Post('me/send-removal-otp')
  async sendRemovalOtp(@Req() req) {
    return this.usersService.sendRemovalOtp(req.user.userId);
  }

  @Throttle({ short: { limit: 10, ttl: 60000 } })
  @Post('me/verify-removal-otp')
  async verifyRemovalOtp(@Req() req, @Body('otp') otp: string) {
    return this.usersService.verifyRemovalOtp(req.user.userId, otp);
  }

  // ── Dynamic wildcard — keep AFTER all static routes ──
  @Get(':id')
  async findOne(@Req() req, @Param('id') id: string) {
    const user = await this.usersService.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const userObj = user.toObject
      ? user.toObject()
      : JSON.parse(JSON.stringify(user));
    userObj.isVerified = !!userObj.isVerified;

    // If fetching someone else's profile and NOT admin, apply strict privacy masks
    if (req.user.userId !== id) {
      const requester = await this.usersService.findById(req.user.userId);
      const isAdmin =
        requester?.roles?.includes('ADMIN') ||
        requester?.roles?.includes('SUPER_ADMIN');
      if (!isAdmin) {
        const privacy = userObj.privacySettings || {};
        const isFollowing = false;
        const isFollowPending = false;
        const hasPendingRequestFromThem = false;
        const isFollowedByThem = false;

        let canViewFullProfile = true;
        if (privacy.profileVisibility === 'private') {
          canViewFullProfile = isFollowing;
        }

        if (!canViewFullProfile) {
          return {
            _id: userObj._id,
            id: userObj._id,
            firstName: userObj.firstName,
            lastName: userObj.lastName,
            username: userObj.username,
            avatar: userObj.avatar,
            bannerUrl: userObj.bannerUrl,
            professionalHeadline: userObj.professionalHeadline,
            roles: userObj.roles,
            privacySettings: {
              profileVisibility: privacy.profileVisibility,
            },
            followersCount: 0,
            followingCount: 0,
            isPrivate: true,
            canViewFullProfile: false,
            isFollowing,
            isFollowPending,
            hasPendingRequestFromThem,
            isFollowedByThem,
            isVerified: !!userObj.isVerified,
          };
        }

        userObj.canViewFullProfile = true;
        userObj.isFollowing = isFollowing;
        userObj.isFollowPending = isFollowPending;
        userObj.hasPendingRequestFromThem = hasPendingRequestFromThem;
        userObj.isFollowedByThem = isFollowedByThem;

        // Strict Privacy checks mapping directly to user privacy preferences
        if (!privacy.showEmail) {
          userObj.email = 'Private';
        }
        if (!privacy.showPhone) {
          userObj.phoneNumber = 'Private';
        }
        if (!privacy.showDob) {
          userObj.dob = undefined;
        }
        if (!privacy.showLocation) {
          userObj.location = undefined;
          userObj.city = undefined;
          userObj.state = undefined;
          userObj.address = undefined;
          userObj.pinCode = undefined;
        }
        if (!privacy.showEducation) {
          userObj.education = undefined;
          userObj.educationList = undefined;
        }
        if (!privacy.showExperience) {
          userObj.experience = undefined;
        }
        if (!privacy.showCertifications) {
          userObj.certifications = undefined;
        }

        // Strip highly private platform fields
        delete userObj.password;
        delete userObj.googleId;
        delete userObj.blockedUsers;
        delete userObj.notificationPreferences;
        delete userObj.globalPreferences;

        return userObj;
      }
    }
    return userObj;
  }

  @Patch('profile')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async updateProfile(@Req() req: any) {
    const updateData: any = {};
    let avatarBuffer: Buffer | null = null;
    let bannerBuffer: Buffer | null = null;

    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
      const parts = req.parts();
      for await (const part of parts) {
        if (part.file) {
          if (part.fieldname === 'avatar') {
            avatarBuffer = await part.toBuffer();
          } else if (part.fieldname === 'banner') {
            bannerBuffer = await part.toBuffer();
          } else {
            // Must consume the stream even if not using it to prevent ECONNRESET/hangs
            await part.toBuffer();
          }
        } else {
          updateData[part.fieldname] = part.value;
        }
      }
    } else {
      Object.assign(updateData, req.body);
    }

    return this.mainProfileService.updateProfile(
      req.user.userId,
      updateData,
      avatarBuffer,
      bannerBuffer,
    );
  }

  @Get('team-members')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async getTeamMembers() {
    return this.usersService.getTeamMembers();
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async findAll() {
    return this.usersService.findAll();
  }

  @Delete('team-member/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  async removeTeamMember(@Param('id') id: string, @Req() req) {
    return this.usersService.removeTeamMember(id, req.user.userId);
  }

  @Post('block/:id')
  async blockUser(@Param('id') id: string, @Req() req) {
    return this.usersService.blockUser(req.user.userId, id);
  }

  @Post('unblock/:id')
  async unblockUser(@Param('id') id: string, @Req() req) {
    return this.usersService.unblockUser(req.user.userId, id);
  }

  @Patch('deactivate')
  async deactivateAccount(@Req() req) {
    return this.usersService.deactivateAccount(req.user.userId);
  }

  @Post('delete-account-request')
  async requestDeletion(@Req() req) {
    return this.usersService.requestAccountDeletion(req.user.userId);
  }

  @Delete('history')
  async clearHistory(@Req() req) {
    // Basic implementation for now
    return { success: true, message: 'History cleared' };
  }

  @Get('export-data')
  async exportData(@Req() req, @Res() res: FastifyReply) {
    const user = await this.usersService.findById(req.user.userId);
    const data = JSON.stringify(user, null, 2);
    res.header('Content-Type', 'application/json');
    res.header(
      'Content-Disposition',
      'attachment; filename=my-freelancehub-data.json',
    );
    return res.send(data);
  }
}
