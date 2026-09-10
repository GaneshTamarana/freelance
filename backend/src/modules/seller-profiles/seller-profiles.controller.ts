import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
} from '@nestjs/common';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  IsBoolean,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { SellerProfilesService } from './seller-profiles.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { FreelancerGuard } from '../auth/guards/freelancer.guard.js';


class UpdateSellerProfileDto {
  @IsString() @IsOptional() avatar?: string;
  @IsString() @IsOptional() bannerUrl?: string;
  @IsString() @IsOptional() @MaxLength(200) professionalTitle?: string;
  @IsString() @IsOptional() @MaxLength(2000) description?: string;
  @IsArray() @IsOptional() skills?: string[];
  @IsArray() @IsOptional() languages?: string[];
  @IsBoolean() @IsOptional() isAvailable?: boolean;
  @IsString() @IsOptional() availabilityStatus?: string;
  @IsNumber() @IsOptional() experienceYears?: number;
  @IsOptional() experience?: any[];
  @IsArray() @IsOptional() companies?: string[];
  @IsArray() @IsOptional() certifications?: {
    title: string;
    issuer: string;
    year: string;
  }[];
  @IsOptional() visibilityPrefs?: any;
  @IsOptional() freelanceSettings?: any;
  @IsString() @IsOptional() timezone?: string;
  @IsString() @IsOptional() introVideo?: string;
  @IsString() @IsOptional() introVideoLink?: string;
  @IsString() @IsOptional() introVideoCaption?: string;
  @IsArray() @IsOptional() education?: any[];
}

@Controller('freelance/sellers')
export class SellerProfilesController {
  constructor(private readonly service: SellerProfilesService) {}

  /** Auth: Get own seller profile — creates empty profile on first visit */
  @UseGuards(JwtAuthGuard)
  @Get('me/profile')
  myProfile(@Request() req) {
    return this.service.getOrCreate(req.user.userId);
  }

  /** Auth: Get onboarding status */
  @UseGuards(JwtAuthGuard)
  @Get('me/onboarding')
  onboarding(@Request() req) {
    return this.service.getOnboardingStatus(req.user.userId);
  }

  /** Public: View recommended top sellers */
  @Get('recommended/top')
  getRecommended() {
    return this.service.getRecommendedSellers(3);
  }

  /** Public: Get Top Rated Freelancers */
  @Get('top-rated')
  getTopRated() {
    return this.service.getTopRatedSellers(8);
  }

  /** Auth: Get saved seller IDs */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved/ids')
  getSavedIds(@Request() req) {
    return this.service.getSavedSellerIds(req.user.userId);
  }

  /** Auth: Get saved seller profiles */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved')
  getSavedSellers(@Request() req) {
    return this.service.getSavedSellers(req.user.userId);
  }

  /** Auth: Save a seller */
  @UseGuards(JwtAuthGuard)
  @Post(':userId/save')
  saveSeller(@Request() req, @Param('userId') sellerId: string) {
    return this.service.saveSeller(req.user.userId, sellerId);
  }

  /** Auth: Unsave a seller */
  @UseGuards(JwtAuthGuard)
  @Delete(':userId/save')
  unsaveSeller(@Request() req, @Param('userId') sellerId: string) {
    return this.service.unsaveSeller(req.user.userId, sellerId);
  }

  /** Public: View a seller's profile */
  @Get(':userId/profile')
  findProfile(@Param('userId') userId: string) {
    return this.service.findByUser(userId);
  }

  /** Public: Get active gigs for a seller */
  @Get(':userId/gigs')
  getGigs(@Param('userId') userId: string) {
    return this.service.getSellerGigs(userId);
  }

  /** Public: Get reviews for a seller */
  @Get(':userId/reviews')
  getReviews(@Param('userId') userId: string) {
    return this.service.getReviews(userId);
  }

  /** Auth: Update own seller profile */
  @UseGuards(JwtAuthGuard)
  @Patch('me/profile')
  update(@Request() req, @Body() dto: UpdateSellerProfileDto) {
    return this.service.update(req.user.userId, dto);
  }

  /** Auth: Add a portfolio item */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Post('me/portfolio')
  addPortfolio(@Request() req, @Body() item: any) {
    return this.service.addPortfolioItem(req.user.userId, item);
  }

  /** Auth: Update a portfolio item */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch('me/portfolio/:itemId')
  updatePortfolio(
    @Request() req,
    @Param('itemId') itemId: string,
    @Body() item: any,
  ) {
    return this.service.updatePortfolioItem(req.user.userId, itemId, item);
  }

  /** Auth: Remove a portfolio item */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Delete('me/portfolio/:itemId')
  removePortfolio(@Request() req, @Param('itemId') itemId: string) {
    return this.service.removePortfolioItem(req.user.userId, itemId);
  }

  /** Auth: Leave a review for an order */
  @UseGuards(JwtAuthGuard)
  @Post('reviews')
  leaveReview(@Request() req, @Body() dto: any) {
    return this.service.addReview({ ...dto, reviewerId: req.user.userId });
  }

  /** Auth: Save payout method (UPI or bank account) */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch('me/payout-method')
  savePayoutMethod(
    @Request() req,
    @Body()
    dto: {
      method: 'upi' | 'bank';
      upiId?: string;
      accountNumber?: string;
      ifsc?: string;
      holderName?: string;
    },
  ) {
    return this.service.savePayoutMethod(req.user.userId, dto);
  }

  /** Auth: Clear saved payout method */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @HttpCode(200)
  @Delete('me/payout-method')
  clearPayoutMethod(@Request() req) {
    return this.service.clearPayoutMethod(req.user.userId);
  }

  /** Auth: Delete own seller profile */
  @UseGuards(JwtAuthGuard)
  @Delete('me/profile')
  deleteMyProfile(@Request() req) {
    return this.service.deleteProfile(req.user.userId);
  }

  /** Auth: Request seller profile deletion (escalates to admin/monitor for escrow & balance review) */
  @UseGuards(JwtAuthGuard)
  @Post('me/request-deletion')
  requestDeletion(@Request() req, @Body() dto: { reason?: string }) {
    return this.service.requestDeletion(req.user.userId, dto?.reason);
  }
}
