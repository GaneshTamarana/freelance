import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { SearchService } from './search.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('search-global')
@UseGuards(JwtAuthGuard)
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('ping')
  ping() {
    return { status: 'ok', module: 'search' };
  }

  @Get('global')
  async globalSearch(
    @Query('q') q: string,
    @Query('filter') filter: string,
    @Query('page') page: string,
    @Request() req,
  ) {
    if (!q || q.trim().length === 0) {
      return {
        users: [],
        jobs: [],
        projects: [],
        classes: [],
        groups: [],
        posts: [],
      };
    }
    const userId = req.user.userId || req.user.id;
    const pageNum = page ? parseInt(page, 10) : 1;
    return this.searchService.globalSearch(q, userId, filter, pageNum);
  }

  @Get('recent')
  async getRecentSearches(@Request() req) {
    const userId = req.user.userId || req.user.id;
    return this.searchService.getRecentSearches(userId);
  }
}
