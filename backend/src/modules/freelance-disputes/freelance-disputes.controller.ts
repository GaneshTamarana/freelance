import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Patch,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FreelanceDisputesService } from './freelance-disputes.service.js';
import {
  RaiseDisputeDto,
  AddDisputeMessageDto,
  ResolveDisputeDto,
} from './dto/dispute.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@Controller('freelance/disputes')
@UseGuards(JwtAuthGuard)
export class FreelanceDisputesController {
  constructor(private readonly service: FreelanceDisputesService) {}

  /** Raise a new dispute */
  @Post()
  raise(@Request() req, @Body() dto: RaiseDisputeDto) {
    return this.service.raise(req.user.userId, dto);
  }

  /** Admin: Get all disputes */
  @Get()
  async all(
    @Request() req,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const userRoles: string[] =
      req.user.roles || (req.user.role ? [req.user.role] : []);
    const isAdmin = userRoles.some(
      (r) => r.toLowerCase() === 'admin' || r.toLowerCase() === 'super_admin',
    );

    if (isAdmin) {
      return this.service.getAll(page, limit);
    }
    return this.service.findForUser(req.user.userId, page, limit);
  }

  /** Get dispute for a specific order */
  @Get('orders/:orderId')
  forOrder(@Param('orderId') orderId: string, @Request() req) {
    const userRoles: string[] =
      req.user.roles || (req.user.role ? [req.user.role] : []);
    const isAdmin = userRoles.some(
      (r) => r.toLowerCase() === 'admin' || r.toLowerCase() === 'super_admin',
    );
    return this.service.getForOrder(orderId, req.user.userId, isAdmin);
  }

  /** Add a message to dispute thread */
  @Post(':id/message')
  addMessage(
    @Param('id') id: string,
    @Request() req,
    @Body() dto: AddDisputeMessageDto,
  ) {
    return this.service.addMessage(id, req.user.userId, dto);
  }

  /** Admin: Resolve a dispute */
  @Patch(':id/resolve')
  @UseGuards(RolesGuard)
  @Roles('admin', 'ADMIN', 'SUPER_ADMIN', 'super_admin')
  resolve(@Param('id') id: string, @Body() dto: ResolveDisputeDto) {
    return this.service.resolve(
      id,
      dto.resolution,
      dto.comment,
      true,
      dto.refundPercent,
    );
  }
}
