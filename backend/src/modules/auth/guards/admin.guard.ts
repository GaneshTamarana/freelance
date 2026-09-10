import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }
    const roles = user.roles || (user.role ? [user.role] : []);
    const isAdmin =
      roles.includes('ADMIN') ||
      roles.includes('SUPER_ADMIN') ||
      user.role === 'ADMIN' ||
      user.role === 'SUPER_ADMIN';

    if (!isAdmin) {
      throw new ForbiddenException(
        'Access denied. Administrator privileges required.',
      );
    }
    return true;
  }
}
