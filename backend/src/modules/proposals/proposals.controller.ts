import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProposalsService } from './proposals.service.js';
import { CreateProposalDto, UpdateProposalDto } from './dto/proposal.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FreelancerGuard } from '../auth/guards/freelancer.guard.js';

@Controller('freelance/proposals')
@UseGuards(JwtAuthGuard)
export class ProposalsController {
  constructor(private readonly service: ProposalsService) {}

  /** Freelancer: Submit a proposal */
  @UseGuards(FreelancerGuard)
  @Post()
  submit(@Request() req, @Body() dto: CreateProposalDto) {
    return this.service.submit(req.user.userId, dto);
  }

  /** Client: View proposals for their project */
  @Get('projects/:projectId')
  byProject(
    @Param('projectId') projectId: string,
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findByProject(
      projectId,
      req.user.userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  /** Freelancer: View own proposals */
  @UseGuards(FreelancerGuard)
  @Get('me')
  mine(@Request() req) {
    return this.service.findByFreelancer(req.user.userId);
  }

  /** View a single proposal by ID */
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.service.findById(id, req.user.userId);
  }

  /** Client: Accept a proposal → creates order (with optional Razorpay payment info) */
  @Patch(':id/accept')
  accept(
    @Param('id') id: string,
    @Request() req,
    @Body() body: { rzpOrderId?: string; rzpPaymentId?: string },
  ) {
    return this.service.accept(id, req.user.userId, {
      rzpOrderId: body?.rzpOrderId,
      rzpPaymentId: body?.rzpPaymentId,
    });
  }

  /** Client: Reject a proposal */
  @Patch(':id/reject')
  reject(@Param('id') id: string, @Request() req) {
    return this.service.reject(id, req.user.userId);
  }

  /** Freelancer: Withdraw own proposal */
  @UseGuards(FreelancerGuard)
  @Patch(':id/withdraw')
  withdraw(@Param('id') id: string, @Request() req) {
    return this.service.withdraw(id, req.user.userId);
  }

  @UseGuards(FreelancerGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() dto: UpdateProposalDto,
  ) {
    return this.service.update(id, req.user.userId, dto);
  }
}
