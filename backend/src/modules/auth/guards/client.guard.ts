import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../../database/schemas/user.schema.js';

@Injectable()
export class ClientGuard implements CanActivate {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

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

    const hasClientRole = userRoles.some(
      (r) =>
        r.toUpperCase() === 'CLIENT' ||
        r.toUpperCase() === 'RECRUITER' ||
        r.toUpperCase() === 'ADMIN' ||
        r.toUpperCase() === 'SUPER_ADMIN',
    );

    if (!hasClientRole) {
      throw new ForbiddenException('Access denied. Client or Recruiter role required.');
    }

    // Verify onboarding / employer data in DB
    const userId = user.userId || user.id;
    const dbUser = await this.userModel.findById(userId).select('+employerData');

    const hasCompany =
      dbUser?.employerData?.companyName?.trim() ||
      dbUser?.candidateData?.company?.trim() ||
      (dbUser as any)?.isRecruiterVerified;

    if (!hasCompany && !userRoles.some((r) => ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'].includes(r.toUpperCase()))) {
      throw new ForbiddenException('Access denied. Client onboarding is incomplete.');
    }

    return true;
  }
}
