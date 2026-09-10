import { Controller, Get, Param } from '@nestjs/common';
import { FreelancePublicProfileService } from './profiles.service.js';
import { FreelancerProfileSummaryDto, ClientProfileSummaryDto } from './dto/profile-summary.dto.js';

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
}
