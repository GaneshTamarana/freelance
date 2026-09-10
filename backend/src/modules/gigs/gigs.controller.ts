import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { GigsService } from './gigs.service.js';
import { CreateGigDto, UpdateGigDto } from './dto/gig.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';
import { FreelancerGuard } from '../auth/guards/freelancer.guard.js';
import { v2 as cloudinaryV2 } from 'cloudinary';


@Controller('freelance/gigs')
export class GigsController {
  constructor(
    private readonly gigsService: GigsService,
    private readonly cloudinaryService: CloudinaryService,
  ) { }

  /** Public: Search/browse gigs */
  @Get()
  findAll(@Query() query: Record<string, any>) {
    return this.gigsService.findAll(query);
  }

  /** Public: Get a single gig */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gigsService.findOne(id, true);
  }

  /** Auth: Create a new gig */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Post()
  create(@Request() req, @Body() dto: CreateGigDto) {
    return this.gigsService.create(req.user.userId, dto);
  }

  /** Auth: Get own gigs */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Get('me')
  myGigs(@Request() req) {
    return this.gigsService.findBySeller(req.user.userId);
  }

  /** Auth: Update a gig */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Request() req, @Body() dto: UpdateGigDto) {
    return this.gigsService.update(id, req.user.userId, dto);
  }

  /** Auth: Publish a gig (make it live) */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/publish')
  publish(@Param('id') id: string, @Request() req) {
    return this.gigsService.publish(id, req.user.userId);
  }

  /** Auth: Pause a gig (hide from search, keep data) */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/pause')
  pause(@Param('id') id: string, @Request() req) {
    return this.gigsService.pause(id, req.user.userId);
  }

  /** Auth: Resume a paused gig */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/unpause')
  unpause(@Param('id') id: string, @Request() req) {
    return this.gigsService.unpause(id, req.user.userId);
  }

  /** Auth: Delete (soft-delete) a gig */
  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.gigsService.delete(id, req.user.userId);
  }

  /** Public: Get all active gigs for a specific seller (for public profile pages) */
  @Get('/freelance/sellers/:sellerId/gigs')
  sellerGigs(@Param('sellerId') sellerId: string) {
    return this.gigsService.findBySellerPublic(sellerId);
  }

  /**
   * Auth: Generate a short-lived Cloudinary signed-upload payload for gig videos.
   *
   * Why direct upload?
   * The backend approach (browser → backend buffer → Cloudinary) keeps the HTTP
   * connection open for the full Cloudinary transfer time (20-60 s for large videos)
   * which causes "Premature close" / proxy timeouts.
   *
   * With a signed upload the flow is:
   *   1. Frontend calls this endpoint → gets signature (instant, <50ms)
   *   2. Frontend posts the video file DIRECTLY to Cloudinary's upload API
   *   3. Cloudinary returns the secure_url, which the frontend stores in the gig form
   *
   * Videos are stored in Cloudinary under folder: freelance-gig-videos/
   * Max file size enforced by Cloudinary: 100 MB (free tier), or higher on paid plans.
   * Allowed formats: mp4, webm, mov, avi, mkv, ogg
   */
  @UseGuards(JwtAuthGuard)
  @Get('video-upload-signature')
  getVideoUploadSignature() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new BadRequestException(
        'Cloudinary is not configured on this server. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      );
    }

    const folder = 'freelance-gig-videos';
    const timestamp = Math.round(Date.now() / 1000);

    const signature = cloudinaryV2.utils.api_sign_request(
      { folder, timestamp },
      apiSecret,
    );

    return {
      cloudName,
      apiKey,
      folder,
      timestamp,
      signature,
      /** Upload endpoint the frontend should POST to */
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
    };
  }

  /** Auth: Upload a file (image or video) for a gig gallery.
   *
   * Allowed types  : JPEG, PNG, WEBP, GIF, SVG  →  image resource  → Cloudinary folder: freelance-gig-images/
   *                  MP4, WEBM, MOV, AVI, MKV, OGG  →  video resource  → Cloudinary folder: freelance-gig-videos/
   *
   * Size limit     : 50 MB (images typically < 10 MB; videos up to 50 MB)
   */
  @UseGuards(JwtAuthGuard)
  @Post('upload')
  async uploadFile(@Request() req) {
    const ALLOWED_IMAGE_TYPES = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/svg+xml',
    ]);
    const ALLOWED_VIDEO_TYPES = new Set([
      'video/mp4',
      'video/webm',
      'video/quicktime', // .mov
      'video/x-msvideo', // .avi
      'video/x-matroska', // .mkv
      'video/ogg',
    ]);
    const ALLOWED_DOCUMENT_TYPES = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);
    const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

    const data = await req.file({ limits: { fileSize: MAX_FILE_SIZE_BYTES } });
    if (!data) throw new BadRequestException('No file provided');

    const mimetype: string = data.mimetype || '';
    const isImage = ALLOWED_IMAGE_TYPES.has(mimetype);
    const isVideo = ALLOWED_VIDEO_TYPES.has(mimetype);
    const isDocument = ALLOWED_DOCUMENT_TYPES.has(mimetype);

    if (!isImage && !isVideo && !isDocument) {
      throw new BadRequestException(
        `File type "${mimetype}" is not allowed. Permitted: Images, Videos, PDF, DOC, DOCX.`,
      );
    }

    let buffer: Buffer;
    try {
      buffer = await data.toBuffer();
    } catch (err: any) {
      // toBuffer() throws when the stream is truncated (file too large) or the
      // connection is reset before the upload completes.
      const msg: string = err?.message || '';
      if (msg.includes('FST_FILES_LIMIT') || msg.includes('limit') || msg.includes('too large')) {
        throw new BadRequestException('File exceeds the 50 MB size limit.');
      }
      throw new BadRequestException(`Upload failed: ${msg || 'connection was closed before the upload completed.'}`);
    }
    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File exceeds the 50 MB size limit.');
    }

    let result: any;
    if (isVideo) {
      // Videos are stored in Cloudinary under: freelance-gig-videos/<public_id>
      result = await this.cloudinaryService.uploadVideo(
        buffer,
        'freelance-gig-videos',
      );
    } else if (isDocument) {
      // Documents are stored as raw resources
      result = await this.cloudinaryService.uploadFile(
        buffer,
        'freelance-gig-documents',
        'raw'
      );
    } else {
      // Images are stored in Cloudinary under: freelance-gig-images/<public_id>
      result = await this.cloudinaryService.uploadImage(
        buffer,
        'freelance-gig-images',
      );
    }

    return {
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: isVideo ? 'video' : isDocument ? 'raw' : 'image',
    };
  }
}

@Controller('gigs')
export class GigsLegacyController {
  constructor(
    private readonly gigsService: GigsService,
    private readonly cloudinaryService: CloudinaryService,
  ) { }

  @Get()
  findAll(@Query() query: Record<string, any>) {
    return this.gigsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gigsService.findOne(id, true);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Post()
  create(@Request() req, @Body() dto: CreateGigDto) {
    return this.gigsService.create(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Get('me')
  myGigs(@Request() req) {
    return this.gigsService.findBySeller(req.user.userId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Get('seller/me')
  myGigsLegacy(@Request() req) {
    return this.gigsService.findBySeller(req.user.userId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Request() req, @Body() dto: UpdateGigDto) {
    return this.gigsService.update(id, req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/publish')
  publish(@Param('id') id: string, @Request() req) {
    return this.gigsService.publish(id, req.user.userId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/pause')
  pause(@Param('id') id: string, @Request() req) {
    return this.gigsService.pause(id, req.user.userId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Patch(':id/unpause')
  unpause(@Param('id') id: string, @Request() req) {
    return this.gigsService.unpause(id, req.user.userId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.gigsService.delete(id, req.user.userId);
  }

  @Get('seller/:sellerId/gigs')
  sellerGigsLegacy(@Param('sellerId') sellerId: string) {
    return this.gigsService.findBySellerPublic(sellerId);
  }

  @Get('sellers/:sellerId/gigs')
  sellerGigs(@Param('sellerId') sellerId: string) {
    return this.gigsService.findBySellerPublic(sellerId);
  }

  @UseGuards(JwtAuthGuard, FreelancerGuard)
  @Post('upload')
  async uploadFile(@Request() req) {
    const ALLOWED_IMAGE_TYPES = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/svg+xml',
    ]);
    const ALLOWED_VIDEO_TYPES = new Set([
      'video/mp4',
      'video/webm',
      'video/quicktime', // .mov
      'video/x-msvideo', // .avi
      'video/x-matroska', // .mkv
      'video/ogg',
    ]);
    const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

    const data = await req.file({ limits: { fileSize: MAX_FILE_SIZE_BYTES } });
    if (!data) throw new BadRequestException('No file provided');

    const mimetype: string = data.mimetype || '';
    const isImage = ALLOWED_IMAGE_TYPES.has(mimetype);
    const isVideo = ALLOWED_VIDEO_TYPES.has(mimetype);

    if (!isImage && !isVideo) {
      throw new BadRequestException(
        `File type "${mimetype}" is not allowed. Permitted images: JPEG, PNG, WEBP, GIF, SVG. Permitted videos: MP4, WEBM, MOV, AVI, MKV.`,
      );
    }

    let buffer: Buffer;
    try {
      buffer = await data.toBuffer();
    } catch (err: any) {
      // toBuffer() throws when the stream is truncated (file too large) or the
      // connection is reset before the upload completes.
      const msg: string = err?.message || '';
      if (msg.includes('FST_FILES_LIMIT') || msg.includes('limit') || msg.includes('too large')) {
        throw new BadRequestException('File exceeds the 50 MB size limit.');
      }
      throw new BadRequestException(`Upload failed: ${msg || 'connection was closed before the upload completed.'}`);
    }
    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File exceeds the 50 MB size limit.');
    }

    let result: any;
    if (isVideo) {
      // Videos → Cloudinary folder: freelance-gig-videos/
      result = await this.cloudinaryService.uploadVideo(
        buffer,
        'freelance-gig-videos',
      );
    } else {
      // Images → Cloudinary folder: freelance-gig-images/
      result = await this.cloudinaryService.uploadImage(
        buffer,
        'freelance-gig-images',
      );
    }

    return {
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: isVideo ? 'video' : 'image',
    };
  }
}
