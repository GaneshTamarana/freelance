import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { SellerProfilesService } from '../../seller-profiles/seller-profiles.service.js';

@Injectable()
export class FreelancerGuard implements CanActivate {
  constructor(private readonly sellerProfilesService: SellerProfilesService) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const userRoles: string[] =
      user.roles && user.roles.length > 0
        ? user.roles
        : user.role
          ? [user.role]
          : [];

    const hasFreelancerRole = userRoles.some(
      (r) => r.toUpperCase() === 'FREELANCER',
    );

    if (!hasFreelancerRole) {
      throw new ForbiddenException('Access denied. Freelancer role required.');
    }

    // Retrieve onboarding status
    const status = await this.sellerProfilesService.getOnboardingStatus(
      user.userId || user.id,
    );

    if (!status?.onboarding?.profileComplete && !status?.freelanceSettings?.marketplaceActivated) {
      throw new ForbiddenException('Access denied. Onboarding is incomplete.');
    }

    return true;
  }
}
