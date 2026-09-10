import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RoleGrantedEvent, RoleRevokedEvent } from '../../../common/events/role.events.js';
import { ResilientSessionService } from '../../../infrastructure/redis/resilient-session.service.js';
import { Role } from '../../../common/enums/role.enum.js';

/**
 * RedisInvalidationListener — listents to role changes and dynamically updates
 * the roles array inside the user's active session stored in Redis/Memory cache.
 *
 * Avoids direct database read and circular dependency issues.
 */
@Injectable()
export class RedisInvalidationListener {
  private readonly logger = new Logger(RedisInvalidationListener.name);

  constructor(
    private readonly sessionService: ResilientSessionService,
  ) {}

  @OnEvent('role.granted')
  async handleRoleGranted(event: RoleGrantedEvent): Promise<void> {
    try {
      const sessionData = await this.sessionService.getSession(event.userId);
      if (sessionData) {
        const roles = sessionData.roles || [];
        if (!roles.includes(event.role)) {
          roles.push(event.role);
        }
        sessionData.roles = roles;
        sessionData.role = this.getPrimaryRole(roles);
        await this.sessionService.saveSession(event.userId, sessionData);
        this.logger.log(`[Redis] Session roles updated (granted ${event.role}) for user ${event.userId}`);
      }
    } catch (e: any) {
      this.logger.error(`Failed to handle role.granted for user ${event.userId}: ${e.message}`);
    }
  }

  @OnEvent('role.revoked')
  async handleRoleRevoked(event: RoleRevokedEvent): Promise<void> {
    try {
      const sessionData = await this.sessionService.getSession(event.userId);
      if (sessionData) {
        const roles = (sessionData.roles || []).filter((r: any) => r !== event.role);
        sessionData.roles = roles;
        sessionData.role = this.getPrimaryRole(roles);
        await this.sessionService.saveSession(event.userId, sessionData);
        this.logger.log(`[Redis] Session roles updated (revoked ${event.role}) for user ${event.userId}`);
      }
    } catch (e: any) {
      this.logger.error(`Failed to handle role.revoked for user ${event.userId}: ${e.message}`);
    }
  }

  private getPrimaryRole(roles: string[]): string {
    if (!roles || roles.length === 0) return Role.USER;
    const ROLE_PRIORITY = [
      Role.SUPER_ADMIN,
      Role.ADMIN,
      Role.TEACHER,
      Role.MONITOR,
      Role.HOST,
      Role.CLIENT,
      Role.FREELANCER,
      Role.STUDENT,
      Role.USER,
    ];
    for (const role of ROLE_PRIORITY) {
      if (roles.includes(role)) return role;
    }
    return roles[0] || Role.USER;
  }
}
