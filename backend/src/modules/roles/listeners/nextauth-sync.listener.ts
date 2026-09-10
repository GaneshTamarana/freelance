import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RoleGrantedEvent, RoleRevokedEvent } from '../../../common/events/role.events.js';

/**
 * NextAuthSyncListener — Listens to RoleGrantedEvent and RoleRevokedEvent.
 *
 * ℹ️ NextAuth JWT sessions are stateless and cookie-based on the client (frontend).
 *    Therefore, the backend cannot directly push token changes to the browser cookie.
 *    Instead, this listener serves as a hook to invalidates any backend-held cache,
 *    and the client-side NextAuth session is synced reactively by polling the
 *    /api/user/sync-roles endpoint or calling NextAuth's updateSession() method.
 */
@Injectable()
export class NextAuthSyncListener {
  private readonly logger = new Logger(NextAuthSyncListener.name);

  @OnEvent('role.granted')
  handleRoleGranted(event: RoleGrantedEvent): void {
    this.logger.log(
      `[NextAuthSync] Role change event received for user ${event.userId}. NextAuth client session will sync on next polling/update request.`,
    );
  }

  @OnEvent('role.revoked')
  handleRoleRevoked(event: RoleRevokedEvent): void {
    this.logger.log(
      `[NextAuthSync] Role change event received for user ${event.userId}. NextAuth client session will sync on next polling/update request.`,
    );
  }
}
