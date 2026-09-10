import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { FreelanceLedgerService } from './freelance-ledger.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FreelancerGuard } from '../auth/guards/freelancer.guard.js';

class WithdrawDto {
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsString()
  upi?: string;

  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsOptional()
  @IsString()
  ifsc?: string;

  @IsOptional()
  @IsString()
  bankName?: string;
}

@Controller('freelance/ledger')
@UseGuards(JwtAuthGuard, FreelancerGuard)
export class FreelanceLedgerController {
  constructor(private readonly ledgerService: FreelanceLedgerService) {}

  /** GET /freelance/ledger/wallet — seller wallet balance + history */
  @Get('wallet')
  async getWallet(
    @Request() req,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('days') days?: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.ledgerService.getWalletBalance(req.user.userId || req.user.id, {
      status,
      search,
      days,
      page,
      limit,
    });
  }

  /** GET /freelance/ledger/balance — simple balance query */
  @Get('balance')
  async getBalance(@Request() req) {
    const wallet = await this.ledgerService.getWalletBalance(
      req.user.userId || req.user.id,
    );
    return {
      balance: wallet.availableBalance,
      pendingBalance: wallet.pendingBalance,
    };
  }

  /** GET /freelance/ledger/history — transaction history */
  @Get('history')
  async getHistory(@Request() req) {
    const wallet = await this.ledgerService.getWalletBalance(
      req.user.userId || req.user.id,
    );
    return wallet.transactions;
  }

  /** POST /freelance/ledger/withdraw — seller initiates a payout to bank/UPI */
  @Throttle({ short: { limit: 3, ttl: 60000 } }) // Max 3 withdrawal attempts per minute
  @Post('withdraw')
  async withdraw(@Request() req, @Body() dto: WithdrawDto) {
    return this.ledgerService.requestPayout(
      req.user.userId || req.user.id,
      dto.amount,
      {
        upi: dto.upi,
        accountNumber: dto.accountNumber,
        ifsc: dto.ifsc,
        bankName: dto.bankName,
      },
    );
  }
}
