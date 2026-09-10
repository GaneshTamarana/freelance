import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // SUPER_ADMIN has access to everything
    // 31: Check both roles array (new system) and role string (legacy)
    // IMPORTANT: Empty array check is needed because `[] || [user.role]` would return `[]` (truthy)
    const userRoles =
      user.roles && user.roles.length > 0
        ? user.roles
        : user.role
          ? [user.role]
          : [];

    console.error(
      `[AUTH][ROLES_GUARD] user=${JSON.stringify({
        userId: user?.userId || user?.id,
        email: user?.email,
        role: user?.role,
        roles: userRoles,
      })} requiredRoles=${JSON.stringify(requiredRoles)}`,
    );

    // 35: SUPER_ADMIN has access to everything
    // We check both the extracted array AND explicitly for the string property for safety
    if (
      userRoles.some((r: string) => r.toUpperCase() === 'SUPER_ADMIN') ||
      (typeof user.role === 'string' &&
        user.role.toUpperCase() === 'SUPER_ADMIN')
    ) {
      return true;
    }

    const hasRole = requiredRoles.some((role) =>
      userRoles.some((r: string) => r.toLowerCase() === role.toLowerCase()),
    );

    if (!hasRole) {
      console.warn(
        `[RolesGuard] Access Denied for User: ${user.userId || user.id}. Roles: ${JSON.stringify(userRoles)}. Required: ${JSON.stringify(requiredRoles)}`,
      );
      throw new ForbiddenException(
        `Access denied. Roles required: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
