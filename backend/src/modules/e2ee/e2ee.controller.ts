import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { E2eeService } from './e2ee.service.js';
import { AuthGuard } from '@nestjs/passport';

@Controller('e2ee')
@UseGuards(AuthGuard('jwt'))
export class E2eeController {
  constructor(private readonly e2eeService: E2eeService) {}

  @Post('register-bundle')
  async registerBundle(@Request() req, @Body() bundle: any) {
    return this.e2eeService.registerKeyBundle(req.user.userId, bundle);
  }

  @Get('bundle/:userId')
  async getBundle(@Param('userId') userId: string) {
    const bundle = await this.e2eeService.getKeyBundle(userId);
    if (!bundle)
      throw new NotFoundException('Key bundle not found for this user');
    return bundle;
  }

  @Post('add-prekeys')
  async addPreKeys(
    @Request() req,
    @Body() body: { keys: { keyId: number; publicKey: string }[] },
  ) {
    return this.e2eeService.addOneTimePreKeys(req.user.userId, body.keys);
  }

  @Post('wrapped-key')
  async storeWrappedKey(@Request() req, @Body('wrappedKey') wrappedKey: string) {
    if (!wrappedKey) {
      throw new BadRequestException('wrappedKey is required');
    }
    await this.e2eeService.storeWrappedKey(req.user.userId, wrappedKey);
    return { success: true };
  }

  @Get('wrapped-key')
  async getWrappedKey(@Request() req) {
    const wrappedKey = await this.e2eeService.getWrappedKey(req.user.userId);
    if (!wrappedKey) {
      throw new NotFoundException('Wrapped key not found for this user');
    }
    return { wrappedKey };
  }
}
