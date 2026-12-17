import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { FreelancePublicProfileService } from './profiles.service.js';
import { FreelancerProfileSummaryDto, ClientProfileSummaryDto } from './dto/profile-summary.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';

@Controller('profiles')
export class FreelancePublicProfileController {
  constructor(private readonly service: FreelancePublicProfileService) {}

  @Get('freelancer/:identifier')
  getFreelancerProfile(@Param('identifier') identifier: string): Promise<FreelancerProfileSummaryDto> {
    return this.service.getFreelancerProfile(identifier);
  }

  @Get('client/:identifier')
  getClientProfile(@Param('identifier') identifier: string): Promise<ClientProfileSummaryDto> {
    return this.service.getClientProfile(identifier);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('admin/:identifier')
  getAdminProfile(@Param('identifier') identifier: string) {
    return this.service.getAdminProfile(identifier);
  }
}
