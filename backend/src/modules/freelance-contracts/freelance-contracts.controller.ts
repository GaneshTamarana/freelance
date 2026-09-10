import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FreelanceContractsService } from './freelance-contracts.service.js';
import { ContractQueryDto, ProposeAmendmentDto } from './dto/freelance-contract.dto.js';

@Controller('freelance/contracts')
@UseGuards(JwtAuthGuard)
export class FreelanceContractsController {
  constructor(private readonly service: FreelanceContractsService) {}

  @Get()
  findAll(@Request() req, @Query() query: ContractQueryDto) {
    const page = query.page ? parseInt(query.page) : 1;
    const limit = query.limit ? parseInt(query.limit) : 20;
    return this.service.findForUser(
      req.user.userId,
      query.role ?? 'client',
      page,
      limit,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.service.findOne(id, req.user.userId);
  }

  @Get(':id/ledger')
  getLedger(@Param('id') id: string, @Request() req) {
    return this.service.getLedger(id, req.user.userId);
  }

  @Get(':id/activity')
  getActivity(@Param('id') id: string, @Request() req) {
    return this.service.getActivity(id, req.user.userId);
  }

  @Get(':id/verify')
  verifyContract(@Param('id') id: string, @Query('hash') hash?: string) {
    return this.service.verifyContract(id, hash);
  }

  @Post(':id/amendments')
  proposeAmendment(
    @Param('id') id: string,
    @Body() dto: ProposeAmendmentDto,
    @Request() req,
  ) {
    return this.service.proposeAmendment(id, req.user.userId, dto);
  }
}
