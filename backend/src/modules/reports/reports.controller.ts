import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  Query,
  HttpCode,
  HttpStatus,
  ConflictException,
} from '@nestjs/common';
import { ReportsService } from './reports.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ReqUser } from '../auth/decorators/user.decorator.js';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /**
   * POST /reports
   * Any authenticated user can submit a report.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createReport(
    @Req() req,
    @Body('reportedEntityType') reportedEntityType: string,
    @Body('reportedEntityId') reportedEntityId: string,
    @Body('reason') reason: string,
    @Body('description') description?: string,
  ) {
    try {
      return await this.reportsService.createReport(
        req.user.userId,
        reportedEntityType,
        reportedEntityId,
        reason,
        description,
      );
    } catch (err) {
      if (err instanceof ConflictException) throw err;
      throw err;
    }
  }

  /**
   * GET /reports
   * Admin & Teacher. Optional query params: ?status=pending&type=post
   */
  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'TEACHER')
  async getReports(
    @ReqUser() user: any,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.reportsService.getReports(status, type, user.userId, user.role);
  }

  /**
   * GET /reports/stats
   * Admin & Teacher summary statistics.
   */
  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'TEACHER')
  async getStats(@ReqUser() user: any) {
    return this.reportsService.getStats(user.userId, user.role);
  }

  /**
   * PATCH /reports/:id/status
   * Admin & Teacher. Update report status.
   */
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'TEACHER')
  async updateReportStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @ReqUser() user: any,
  ) {
    return this.reportsService.updateReportStatus(
      id,
      status,
      user.userId,
      user.role,
    );
  }
}
