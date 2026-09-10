import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RoleGrantedEvent, RoleRevokedEvent } from '../../../common/events/role.events.js';

/**
 * AuditLogListener — Reacts to RoleGranted and RoleRevoked events.
 * Writes a structured audit entry for every role mutation.
 *
 * Extend this to persist to a dedicated AuditLog collection or
 * forward to an external observability system (Datadog, etc.).
 */
@Injectable()
export class AuditLogListener {
  private readonly logger = new Logger(AuditLogListener.name);

  @OnEvent('role.granted')
  handleRoleGranted(event: RoleGrantedEvent): void {
    this.logger.log(
      `[AUDIT] Role GRANTED | user=${event.userId} role=${event.role} by=${event.grantedBy ?? 'system'} at=${event.timestamp.toISOString()}`,
    );
  }

  @OnEvent('role.revoked')
  handleRoleRevoked(event: RoleRevokedEvent): void {
    this.logger.log(
      `[AUDIT] Role REVOKED | user=${event.userId} role=${event.role} by=${event.revokedBy ?? 'system'} at=${event.timestamp.toISOString()}`,
    );
  }
}
