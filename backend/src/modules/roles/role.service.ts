import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId, Types } from 'mongoose';
import type { ClientSession } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { Role } from '../../common/enums/role.enum.js';
import {
  RoleGrantedEvent,
  RoleRevokedEvent,
  RolesSyncedEvent,
} from '../../common/events/role.events.js';

/**
 * RoleService — Single Source of Truth for all role operations.
 *
 * Responsibilities:
 *  - grantRole()  : Atomically add a role via $addToSet
 *  - revokeRole() : Atomically remove a role via $pull
 *  - hasRole()    : Read-only check
 *  - syncRoles()  : Fetch current roles from DB and emit RolesSyncedEvent
 *
 * ⚠️  This service does NOT create business profiles.
 *     Profile creation is the responsibility of each onboarding module.
 *     Onboarding modules call RoleService.grantRole() INSIDE their own transaction.
 */
@Injectable()
export class RoleService {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Atomically add a role to a user's roles array.
   * Uses $addToSet to prevent duplicates.
   *
   * @param userId   MongoDB ObjectId string of the target user
   * @param role     Role enum value to grant
   * @param session  Optional MongoDB ClientSession (for use inside transactions)
   * @param grantedBy Optional actor userId (for audit trail)
   */
  async grantRole(
    userId: string,
    role: Role,
    session?: ClientSession,
    grantedBy?: string,
  ): Promise<UserDocument> {
    if (!isValidObjectId(userId)) {
      throw new NotFoundException(`Invalid user ID: ${userId}`);
    }

    const query = this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId) },
      { $addToSet: { roles: role } },
      { new: true },
    );

    if (session) {
      query.session(session);
    }

    const updated = await query.exec();

    if (!updated) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    this.logger.log(`[RoleService] Granted '${role}' to user ${userId}`);

    this.eventEmitter.emit(
      'role.granted',
      new RoleGrantedEvent(userId, role, new Date(), grantedBy),
    );

    return updated;
  }

  /**
   * Atomically remove a role from a user's roles array.
   * Uses $pull to safely remove the specific role.
   * The USER base role cannot be revoked.
   *
   * @param userId   MongoDB ObjectId string of the target user
   * @param role     Role enum value to revoke
   * @param session  Optional MongoDB ClientSession (for use inside transactions)
   * @param revokedBy Optional actor userId (for audit trail)
   */
  async revokeRole(
    userId: string,
    role: Role,
    session?: ClientSession,
    revokedBy?: string,
  ): Promise<UserDocument> {
    if (!isValidObjectId(userId)) {
      throw new NotFoundException(`Invalid user ID: ${userId}`);
    }

    if (role === Role.USER) {
      throw new Error('The USER base role cannot be revoked.');
    }

    const query = this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId) },
      { $pull: { roles: role } },
      { new: true },
    );

    if (session) {
      query.session(session);
    }

    const updated = await query.exec();

    if (!updated) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    this.logger.log(`[RoleService] Revoked '${role}' from user ${userId}`);

    this.eventEmitter.emit(
      'role.revoked',
      new RoleRevokedEvent(userId, role, new Date(), revokedBy),
    );

    return updated;
  }

  /**
   * Read-only check: does a user currently hold a specific role?
   */
  async hasRole(userId: string, role: Role): Promise<boolean> {
    if (!isValidObjectId(userId)) return false;
    const user = await this.userModel
      .findOne({ _id: new Types.ObjectId(userId), roles: role })
      .select('_id')
      .lean();
    return !!user;
  }

  /**
   * Fetch the current roles array from DB and emit RolesSyncedEvent
   * so session listeners can update NextAuth/Redis state.
   */
  async syncRoles(userId: string): Promise<Role[]> {
    if (!isValidObjectId(userId)) return [];
    const user = await this.userModel
      .findById(userId)
      .select('roles')
      .lean();

    const roles = (user?.roles ?? []) as Role[];

    this.eventEmitter.emit(
      'role.synced',
      new RolesSyncedEvent(userId, roles),
    );

    return roles;
  }
}
