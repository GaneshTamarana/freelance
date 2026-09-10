import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { ClientProfilesService } from './client-profiles.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UpdateClientProfileDto } from './dto/client-profile.dto.js';

@Controller('freelance/clients')
export class ClientProfilesController {
  constructor(private readonly service: ClientProfilesService) {}

  /** Auth: Get own client profile + stats */
  @UseGuards(JwtAuthGuard)
  @Get('me/profile')
  getMyProfile(@Request() req) {
    return this.service.getMyClientProfile(req.user.userId);
  }

  /** Auth: Get onboarding status */
  @UseGuards(JwtAuthGuard)
  @Get('me/onboarding')
  getOnboarding(@Request() req) {
    return this.service.getOnboardingStatus(req.user.userId);
  }

  /** Auth: Update own client profile (company info, industry, etc.) */
  @UseGuards(JwtAuthGuard)
  @Patch('me/profile')
  updateMyProfile(
    @Request() req,
    @Body() dto: UpdateClientProfileDto,
  ) {
    return this.service.updateMyClientProfile(req.user.userId, dto);
  }

  /** Public: View a client profile by userId or username */
  @Get(':identifier/profile')
  getClientProfile(@Param('identifier') identifier: string) {
    return this.service.getClientPublicProfile(identifier);
  }
}
