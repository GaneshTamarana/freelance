import {
  Controller,
  Get,
  Patch,
  UseGuards,
  Req,
  Param,
} from '@nestjs/common';
import { MainProfileService } from './main-profile.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Throttle } from '@nestjs/throttler';

@Controller('main-profile')
@UseGuards(JwtAuthGuard)
export class MainProfileController {
  constructor(private readonly service: MainProfileService) {}

  @Get('me')
  async getMyProfile(@Req() req) {
    return this.service.getMyProfile(req.user.userId);
  }

  @Get(':id')
  async getPublicProfile(@Param('id') id: string) {
    return this.service.getPublicProfile(id);
  }

  @Patch('me')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async updateMyProfile(@Req() req: any) {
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
            await part.toBuffer();
          }
        } else {
          updateData[part.fieldname] = part.value;
        }
      }
    } else {
      Object.assign(updateData, req.body);
    }

    return this.service.updateProfile(
      req.user.userId,
      updateData,
      avatarBuffer,
      bannerBuffer,
    );
  }
}
