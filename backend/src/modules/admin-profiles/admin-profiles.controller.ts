import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AdminProfilesService } from './admin-profiles.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';
import { UpdateAdminProfileDto } from './dto/admin-profile.dto.js';

@Controller('freelance/admins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
export class AdminProfilesController {
  constructor(private readonly service: AdminProfilesService) {}

  @Get('me/profile')
  getMyProfile(@Request() req) {
    return this.service.getOrCreate(req.user.userId);
  }

  @Patch('me/profile')
  updateMyProfile(@Request() req, @Body() dto: UpdateAdminProfileDto) {
    return this.service.updateMyProfile(req.user.userId, dto);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  findAll() {
    return this.service.findAll();
  }

  @Get(':identifier/profile')
  getAdminProfile(@Param('identifier') identifier: string) {
    return this.service.findByUser(identifier);
  }
}
