import { Module, Global } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../../database/schemas/user.schema.js';
import { RoleService } from './role.service.js';
import { RoleMigrationService } from './role-migration.service.js';
import { AuditLogListener } from './listeners/audit-log.listener.js';
import { RedisInvalidationListener } from './listeners/redis-invalidation.listener.js';
import { NextAuthSyncListener } from './listeners/nextauth-sync.listener.js';
import { RedisModule } from '../../infrastructure/redis/redis.module.js';

/**
 * RoleModule is declared @Global so RoleService can be injected anywhere
 * without re-importing the module in every feature module.
 */
@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
    ]),
    RedisModule,
  ],
  providers: [
    RoleService,
    RoleMigrationService,
    AuditLogListener,
    RedisInvalidationListener,
    NextAuthSyncListener,
  ],
  exports: [RoleService],
})
export class RoleModule {}
