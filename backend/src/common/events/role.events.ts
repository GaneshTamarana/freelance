import { Role } from '../../common/enums/role.enum.js';

/**
 * Emitted by RoleService after a role is successfully added to a user.
 * Any listener can react independently (NextAuth sync, Redis, audit, analytics).
 */
export class RoleGrantedEvent {
  constructor(
    public readonly userId: string,
    public readonly role: Role,
    public readonly timestamp: Date = new Date(),
    public readonly grantedBy?: string, // actor userId (admin, system, self)
  ) {}
}

/**
 * Emitted by RoleService after a role is successfully removed from a user.
 */
export class RoleRevokedEvent {
  constructor(
    public readonly userId: string,
    public readonly role: Role,
    public readonly timestamp: Date = new Date(),
    public readonly revokedBy?: string,
  ) {}
}

/**
 * Emitted by RoleService after syncRoles() fetches fresh role data from DB.
 */
export class RolesSyncedEvent {
  constructor(
    public readonly userId: string,
    public readonly roles: Role[],
    public readonly timestamp: Date = new Date(),
  ) {}
}
