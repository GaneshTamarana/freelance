import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FreelanceReviewsService } from './freelance-reviews.service.js';
import { CreateReviewDto } from './dto/review.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('freelance/reviews')
export class FreelanceReviewsController {
  constructor(private readonly service: FreelanceReviewsService) {}

  /** Submit a review — max 5 per minute to prevent spam */
  @UseGuards(JwtAuthGuard)
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  @Post()
  submit(@Request() req, @Body() dto: CreateReviewDto) {
    return this.service.submit(req.user.userId, dto);
  }

  /** Get all reviews left for a specific user (Public) */
  @Get(['users/:userId', 'user/:userId'])
  forUser(@Param('userId') userId: string) {
    return this.service.getForUser(userId);
  }

  /** Get reviews for a specific order */
  @UseGuards(JwtAuthGuard)
  @Get(['orders/:orderId', 'order/:orderId'])
  forOrder(@Param('orderId') orderId: string) {
    return this.service.getForOrder(orderId);
  }

  /** Get reviews for a specific gig (Public) */
  @Get(['gigs/:gigId', 'gig/:gigId'])
  forGig(@Param('gigId') gigId: string) {
    return this.service.getForGig(gigId);
  }

  /** Check if the current user already reviewed a specific order */
  @UseGuards(JwtAuthGuard)
  @Get('check')
  check(
    @Request() req,
    @Query('orderId') orderId: string,
    @Query('reviewType') reviewType: string,
  ) {
    return this.service.hasReviewed(req.user.userId, orderId, reviewType);
  }
}
