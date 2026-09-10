import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { SavedGigsService } from './saved-gigs.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('freelance/gigs')
export class SavedGigsController {
  constructor(private readonly savedGigsService: SavedGigsService) {}

  /** Auth: Get all saved gigs for the current user */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved')
  getSavedGigs(@Request() req: any) {
    return this.savedGigsService.getSavedGigs(req.user.userId);
  }

  /** Auth: Get saved gig IDs (for bookmark state on cards) */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved/ids')
  getSavedGigIds(@Request() req: any) {
    return this.savedGigsService.getSavedGigIds(req.user.userId);
  }

  /** Auth: Save a gig */
  @UseGuards(JwtAuthGuard)
  @Post(':id/save')
  saveGig(@Param('id') id: string, @Request() req: any) {
    return this.savedGigsService.saveGig(req.user.userId, id);
  }

  /** Auth: Unsave a gig */
  @UseGuards(JwtAuthGuard)
  @Delete(':id/save')
  unsaveGig(@Param('id') id: string, @Request() req: any) {
    return this.savedGigsService.unsaveGig(req.user.userId, id);
  }
}
