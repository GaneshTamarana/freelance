import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { FreelanceProject, FreelanceProjectDocument } from '../../database/schemas/freelance-project.schema.js';
import { Gig, GigDocument } from '../../database/schemas/gig.schema.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(FreelanceProject.name) private freelanceProjectModel: Model<FreelanceProjectDocument>,
    @InjectModel(Gig.name) private gigModel: Model<GigDocument>,
    private readonly redis: RedisService,
  ) {}

  async globalSearch(
    query: string,
    userId: string,
    filter?: string,
    page: number = 1,
  ) {
    const skip = (page - 1) * 10;

    // Track search term if it's the first page
    if (page === 1 && query.trim().length >= 2) {
      this.trackSearchTerm(query, userId).catch(() => {});
    }

    // Handle hashtag searches: if query starts with #, strip it
    const searchTerms = query.startsWith('#') ? query.substring(1) : query;

    if (!searchTerms.trim()) {
      return {
        users: [],
        jobs: [],
        projects: [],
        classes: [],
        groups: [],
        posts: [],
        gigs: [],
      };
    }

    const regex = new RegExp(searchTerms, 'i');
    const results: any = {
      users: [],
      jobs: [],
      projects: [],
      classes: [],
      groups: [],
      posts: [],
      gigs: [],
    };

    const promises: Promise<any>[] = [];

    // 1. Users Search (Freelancers & Clients)
    if (!filter || filter === 'people') {
      promises.push(
        this.userModel
          .find({
            $or: [
              { firstName: regex },
              { lastName: regex },
              { username: regex },
              { email: regex },
            ],
            roles: { $nin: ['ADMIN', 'SUPER_ADMIN'] },
            _id: { $ne: new Types.ObjectId(userId) },
          })
          .skip(skip)
          .limit(10)
          .lean()
          .exec()
          .then((users) => {
            results.users = users.map((u) => ({
              _id: u._id.toString(),
              firstName: u.firstName,
              lastName: u.lastName,
              username: u.username,
              avatar: u.avatar,
              roles: u.roles,
              professionalHeadline: (u as any).professionalHeadline,
              isFollowing: false,
              type: 'user',
            }));
          }),
      );
    }

    // 2. Freelance Projects Search
    if (
      !filter ||
      filter === 'projects' ||
      filter === 'freelance'
    ) {
      promises.push(
        this.freelanceProjectModel
          .find({
            $or: [
              { title: regex },
              { description: regex },
              { skillsRequired: regex },
              { category: regex },
            ],
            status: 'open',
          })
          .skip(skip)
          .limit(20)
          .lean()
          .exec()
          .then((projects) => {
            results.projects = projects.map((project) => ({
              ...project,
              type: 'project',
            }));
          }),
      );
    }

    // 3. Gigs Search (Freelance Services)
    if (!filter || filter === 'gigs' || filter === 'freelance') {
      promises.push(
        this.gigModel
          .find({
            $or: [
              { title: regex },
              { tags: regex },
              { description: regex },
              { category: regex },
            ],
            status: 'active',
          })
          .populate('sellerId', 'firstName lastName avatar username')
          .skip(skip)
          .limit(10)
          .lean()
          .exec()
          .then((gigs) => {
            results.gigs = gigs.map((g) => ({ ...g, type: 'gig' }));
          }),
      );
    }

    await Promise.all(promises);
    return results;
  }

  async getRecentSearches(userId: string): Promise<string[]> {
    const recentKey = `global:recentsearch:${userId}`;
    try {
      const redisRecent = await this.redis.lrange(recentKey, 0, 4);
      if (redisRecent && redisRecent.length > 0) {
        return redisRecent;
      }
    } catch (e: any) {
      this.logger.debug(`Redis failed for global recent search: ${e.message}`);
    }

    // Persistent fallback: MongoDB
    try {
      const user = await this.userModel
        .findById(userId)
        .select('recentGlobalSearches')
        .lean();
      return user?.recentGlobalSearches?.slice(0, 5) || [];
    } catch (e: any) {
      this.logger.warn(`MongoDB failed for recent global search: ${e.message}`);
      return [];
    }
  }

  private async trackSearchTerm(term: string, userId: string): Promise<void> {
    const normalized = term.trim();
    if (normalized.length < 2) return;

    const recentKey = `global:recentsearch:${userId}`;

    // 1. Redis (LPUSH + LREM + LTRIM)
    try {
      await this.redis.eval(
        "redis.call('LREM', KEYS[1], 0, ARGV[1]); redis.call('LPUSH', KEYS[1], ARGV[1]); redis.call('LTRIM', KEYS[1], 0, 9);",
        1,
        recentKey,
        normalized,
      );
    } catch (e: any) {
      this.logger.warn(`Redis tracking failed: ${e.message}`);
    }

    // 2. MongoDB
    try {
      await this.userModel.updateOne(
        { _id: userId },
        { $pull: { recentGlobalSearches: normalized } },
      );
      await this.userModel.updateOne(
        { _id: userId },
        {
          $push: {
            recentGlobalSearches: {
              $each: [normalized],
              $position: 0,
              $slice: 10,
            },
          },
        },
      );
    } catch (e: any) {
      this.logger.error(
        `Failed to persist global search history: ${e.message}`,
      );
    }
  }
}
