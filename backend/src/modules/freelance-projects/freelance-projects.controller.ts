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
} from '@nestjs/common';
import { FreelanceProjectsService } from './freelance-projects.service.js';
import { CreateProjectDto, UpdateProjectDto } from './dto/project-v2.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('freelance/projects')
export class FreelanceProjectsController {
  constructor(private readonly service: FreelanceProjectsService) {} // Reload trigger

  /** Public: Browse open projects */
  @Get()
  findAll(@Query() query: Record<string, any>) {
    return this.service.findAll(query);
  }

  /** Auth: Get own posted projects — must be before :id to avoid shadowing */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  myProjects(@Request() req) {
    return this.service.findByClient(req.user.userId);
  }

  /** Auth: Get client stats */
  @UseGuards(JwtAuthGuard)
  @Get('clients/:id/stats')
  getClientStats(@Param('id') id: string) {
    return this.service.getClientStats(id);
  }

  /** Public/Auth: Get recommended clients */
  @Get('recommended-clients')
  getRecommendedClients() {
    return this.service.getRecommendedClients();
  }

  /** Public: Get aggregations for marketplace (skills/categories) */
  @Get('stats/marketplace-aggregations')
  getMarketplaceAggregations() {
    return this.service.getMarketplaceAggregations();
  }

  /** Auth: Get full saved projects list */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved')
  getSavedProjects(@Request() req) {
    return this.service.getSavedProjects(req.user.userId);
  }

  /** Auth: Get saved project IDs */
  @UseGuards(JwtAuthGuard)
  @Get('me/saved/ids')
  getSavedProjectIds(@Request() req) {
    return this.service.getSavedProjectIds(req.user.userId);
  }

  /** Auth: Save a project */
  @UseGuards(JwtAuthGuard)
  @Post(':id/save')
  saveProject(@Param('id') id: string, @Request() req) {
    return this.service.toggleSaveProject(req.user.userId, id, 'save');
  }

  /** Auth: Unsave a project */
  @UseGuards(JwtAuthGuard)
  @Delete(':id/save')
  unsaveProject(@Param('id') id: string, @Request() req) {
    return this.service.toggleSaveProject(req.user.userId, id, 'unsave');
  }

  /** Public: Get project details */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  /** Auth: Post a new project (client) */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Request() req, @Body() dto: CreateProjectDto) {
    return this.service.create(req.user.userId, dto);
  }

  /** Auth: Update a project */
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.service.update(id, req.user.userId, dto);
  }

  /** Auth: Close a project (no more proposals) */
  @UseGuards(JwtAuthGuard)
  @Patch(':id/close')
  close(@Param('id') id: string, @Request() req) {
    return this.service.close(id, req.user.userId);
  }

  /** Auth: Delete a project */
  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.service.remove(id, req.user.userId);
  }
}
