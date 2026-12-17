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
  Logger,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { SellerProfilesService } from '../seller-profiles/seller-profiles.service.js';
import { Throttle } from '@nestjs/throttler';
import { FreelanceOrdersService } from './freelance-orders.service.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';
import {
  CreateFromProposalDto,
  CreateFromGigDto,
  SendMessageDto,
  SubmitDeliveryDto,
  UpdateMilestoneDto,
  RequestRevisionDto,
  SubmitRequirementsDto,
  RequestOrderDto,
  ClaimFundsDto,
  ProposeSessionSlotsDto,
  ConfirmSessionSlotDto,
} from './dto/freelance-order.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FreelancerGuard } from '../auth/guards/freelancer.guard.js';
import {
  ClientProfile,
  ClientProfileDocument,
} from '../../database/schemas/client-profile.schema.js';

@Controller('freelance/orders')
@UseGuards(JwtAuthGuard)
export class FreelanceOrdersController {
  private readonly logger = new Logger('FreelanceOrdersController');
  constructor(
    private readonly service: FreelanceOrdersService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly sellerProfilesService: SellerProfilesService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(ClientProfile.name)
    private readonly clientProfileModel: Model<ClientProfileDocument>,
  ) {
    this.logger.log('FreelanceOrdersController initialized');
  }

  /**
   * Upload a delivery attachment — accepts any file type a freelancer
   * might need to deliver (images, code, zip, PDF, etc.)
   */
  @UseGuards(FreelancerGuard)
  @Post('upload-delivery')
  async uploadDelivery(@Request() req) {
    const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB for deliverables

    // Block known dangerous executable types only
    const BLOCKED_MIMETYPES = new Set([
      'application/x-msdownload', // .exe
      'application/x-msdos-program',
      'application/x-sh', // shell scripts uploaded directly
      'application/x-bat',
    ]);

    const data = await req.file({ limits: { fileSize: MAX_FILE_SIZE_BYTES } });
    if (!data) throw new BadRequestException('No file provided');

    const mimetype: string = data.mimetype || 'application/octet-stream';
    if (BLOCKED_MIMETYPES.has(mimetype)) {
      throw new BadRequestException(
        `File type "${mimetype}" is not allowed as a delivery.`,
      );
    }

    const buffer = await data.toBuffer();
    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File exceeds the 500 MB size limit.');
    }

    const isImage = mimetype.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(data.filename);
    const isPdf = mimetype === 'application/pdf' || data.filename.toLowerCase().endsWith('.pdf');
    const isVideo = mimetype.startsWith('video/') || /\.(mp4|webm|ogg|mov|avi|mkv|flv|wmv)$/i.test(data.filename);
    const isAudio = mimetype.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|webm)$/i.test(data.filename);

    let resourceType: 'auto' | 'image' | 'video' | 'raw' = 'raw';
    const options: any = {
      use_filename: true,
      unique_filename: true,
      filename_override: data.filename,
    };

    if (isImage || isPdf) {
      resourceType = 'image';
      if (isPdf) {
        options.format = 'pdf';
      }
    } else if (isVideo || isAudio) {
      resourceType = 'video';
    }

    const result = await this.cloudinaryService.uploadFile(
      buffer,
      'workroom-deliveries',
      resourceType,
      options,
    );
    return {
      url: (result as any).secure_url,
      publicId: (result as any).public_id,
    };
  }

  @Get('ping')
  ping() {
    return { status: 'ok', msg: 'FreelanceOrdersController is reachable' };
  }

  @UseGuards(FreelancerGuard)
  @Post('claim-payout')
  claimFunds(@Body() dto: ClaimFundsDto, @Request() req) {
    this.logger.log(`Claim payout requested for order ${dto.orderId}`);
    return this.service.claimFunds(dto.orderId, req.user.userId);
  }

  /** Direct order creation from a gig (legacy / payment-verify flow) */
  @Post('from-gig')
  createFromGig(@Request() req, @Body() dto: CreateFromGigDto) {
    return this.service.createFromGig(req.user.userId, dto);
  }

  /** NEW: Phase 1 — Client Requests the Gig */
  @Throttle({ short: { limit: 5, ttl: 60000 } }) // Max 5 order requests per minute
  @Post('request')
  requestOrder(@Request() req, @Body() dto: RequestOrderDto) {
    return this.service.requestOrder(req.user.userId, dto);
  }

  /** NEW: Phase 3 — Seller Accepts the Order Request */
  @UseGuards(FreelancerGuard)
  @Patch(':orderId/accept')
  acceptOrder(@Param('orderId') orderId: string, @Request() req) {
    return this.service.acceptOrder(orderId, req.user.userId);
  }

  /** NEW: Phase 3 — Seller Declines the Order Request */
  @UseGuards(FreelancerGuard)
  @Patch(':orderId/decline')
  declineOrder(@Param('orderId') orderId: string, @Request() req) {
    return this.service.declineOrder(orderId, req.user.userId);
  }

  /** NEW: Phase 1 — Client Cancels Request */
  @Patch(':orderId/cancel-request')
  cancelRequest(@Param('orderId') orderId: string, @Request() req) {
    return this.service.cancelOrderRequest(orderId, req.user.userId);
  }

  @Get('me')
  async myOrders(
    @Request() req,
    @Query('role') role: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    if (role !== 'client' && role !== 'seller') {
      throw new BadRequestException('Role query parameter must be "client" or "seller"');
    }

    const userRoles: string[] =
      req.user.roles && req.user.roles.length > 0
        ? req.user.roles
        : req.user.role
          ? [req.user.role]
          : [];

    if (role === 'seller') {
      const hasFreelancerRole = userRoles.some(
        (r) => r.toUpperCase() === 'FREELANCER',
      );
      if (!hasFreelancerRole) {
        throw new ForbiddenException('Access denied. Freelancer role required.');
      }
      const status = await this.sellerProfilesService.getOnboardingStatus(req.user.userId);
      if (!status?.onboarding?.profileComplete && !status?.freelanceSettings?.marketplaceActivated) {
        throw new ForbiddenException('Access denied. Freelancer onboarding is incomplete.');
      }
    } else if (role === 'client') {
      const hasClientRole = userRoles.some(
        (r) => r.toUpperCase() === 'CLIENT',
      );
      if (!hasClientRole) {
        throw new ForbiddenException('Access denied. Client role required.');
      }
      const clientProfile = await this.clientProfileModel
        .findOne({ userId: new Types.ObjectId(req.user.userId) } as any)
        .select('companyName onboarding.profileComplete')
        .lean();
      if (!clientProfile?.companyName?.trim() && !clientProfile?.onboarding?.profileComplete) {
        throw new ForbiddenException('Access denied. Client onboarding is incomplete.');
      }
    }

    const internalRole = role === 'seller' ? 'freelancer' : 'client';
    return this.service.findForUser(req.user.userId, internalRole, page, limit);
  }

  /** Seller analytics */
  @UseGuards(FreelancerGuard)
  @Get('me/analytics')
  analytics(@Request() req) {
    return this.service.getSellerAnalytics(req.user.userId);
  }

  /** Analytics for a specific Gig */
  @UseGuards(FreelancerGuard)
  @Get('gigs/:gigId/analytics')
  gigAnalytics(@Param('gigId') gigId: string, @Request() req) {
    return this.service.getGigAnalytics(gigId, req.user.userId);
  }

  /** Get full order / workroom details */
  @Get(':orderId')
  findOne(@Param('orderId') orderId: string, @Request() req) {
    return this.service.findOne(
      orderId,
      req.user.userId,
      req.user.roles || [req.user.role],
    );
  }

  /** Client: Submit requirements to start the project */
  @Post(':orderId/requirements')
  submitRequirements(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: SubmitRequirementsDto,
  ) {
    return this.service.submitRequirements(orderId, req.user.userId, dto);
  }

  /** Both: Send a chat message — max 30 per minute */
  @Throttle({ short: { limit: 30, ttl: 60000 } })
  @Post(':orderId/messages/client')
  sendMessageAsClient(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: SendMessageDto,
  ) {
    return this.service.sendMessage(orderId, req.user.userId, 'client', dto);
  }

  @Throttle({ short: { limit: 30, ttl: 60000 } })
  @UseGuards(FreelancerGuard)
  @Post(':orderId/messages/freelancer')
  sendMessageAsFreelancer(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: SendMessageDto,
  ) {
    return this.service.sendMessage(
      orderId,
      req.user.userId,
      'freelancer',
      dto,
    );
  }

  /** Freelancer: Update milestone status */
  @UseGuards(FreelancerGuard)
  @Patch(':orderId/milestones')
  updateMilestone(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: UpdateMilestoneDto,
  ) {
    return this.service.updateMilestone(orderId, req.user.userId, dto);
  }

  /** Freelancer: Submit final delivery */
  @UseGuards(FreelancerGuard)
  @Post(':orderId/deliver')
  submitDelivery(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: SubmitDeliveryDto,
  ) {
    return this.service.submitDelivery(orderId, req.user.userId, dto);
  }

  /** Client: Request a revision */
  @Post(':orderId/revision')
  requestRevision(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: RequestRevisionDto,
  ) {
    return this.service.requestRevision(orderId, req.user.userId, dto);
  }

  /** Client: Approve delivery and complete order */
  @Patch(':orderId/complete')
  completeOrder(@Param('orderId') orderId: string, @Request() req) {
    return this.service.completeOrder(orderId, req.user.userId);
  }

  /** Client: Release escrow for a specific milestone */
  @Post(':orderId/milestones/:milestoneId/release')
  releaseMilestone(
    @Param('orderId') orderId: string,
    @Param('milestoneId') milestoneId: string,
    @Request() req,
  ) {
    return this.service.releaseMilestone(orderId, milestoneId, req.user.userId);
  }

  /** Freelancer: Propose available session time slots */
  @UseGuards(FreelancerGuard)
  @Post(':orderId/session/propose')
  proposeSessionSlots(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: ProposeSessionSlotsDto,
  ) {
    return this.service.proposeSessionSlots(
      orderId,
      req.user.userId,
      dto.proposedTimes,
      dto.durationMinutes,
    );
  }

  /** Client: Confirm a session slot */
  @Post(':orderId/session/confirm')
  confirmSessionSlot(
    @Param('orderId') orderId: string,
    @Request() req,
    @Body() dto: ConfirmSessionSlotDto,
  ) {
    return this.service.confirmSessionSlot(
      orderId,
      req.user.userId,
      dto.selectedTime,
    );
  }

  /** Freelancer: Mark session as started */
  @UseGuards(FreelancerGuard)
  @Patch(':orderId/session/start')
  startSession(@Param('orderId') orderId: string, @Request() req) {
    return this.service.startSession(orderId, req.user.userId);
  }

  /** Freelancer: Mark session as ended */
  @UseGuards(FreelancerGuard)
  @Patch(':orderId/session/end')
  endSession(@Param('orderId') orderId: string, @Request() req) {
    return this.service.endSession(orderId, req.user.userId);
  }
}
