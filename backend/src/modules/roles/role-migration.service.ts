import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { Role } from '../../common/enums/role.enum.js';

@Injectable()
export class RoleMigrationService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RoleMigrationService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectConnection() private readonly connection: mongoose.Connection,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.logger.log('🚀 Running startup Role and Profile integrity migration...');
    try {
      await this.migrateRoles();
      this.logger.log('✅ Role and Profile integrity migration completed successfully.');
    } catch (e: any) {
      this.logger.error(`❌ Role and Profile integrity migration failed: ${e.message}`, e.stack);
    }
  }

  private async migrateRoles(): Promise<void> {
    // 0. Direct raw mongo updates to fix corrupt legacy fields first to prevent Mongoose validation crashes during queries
    try {
      await this.userModel.updateMany(
        { languages: { $type: 'string' } } as any,
        [{ $set: { languages: ['$languages'] } }] as any,
      ).exec();

      await this.userModel.updateMany(
        { socialLinks: { $type: 'array' } } as any,
        { $set: { socialLinks: {} } } as any,
      ).exec();
      this.logger.log('Healed legacy user documents (languages & socialLinks fields) in MongoDB.');
    } catch (e: any) {
      this.logger.warn(`Failed to auto-heal legacy user fields: ${e.message}`);
    }

    const users = await this.userModel.find({}).lean().exec();
    this.logger.log(`Scanning ${users.length} user records...`);

    let userAddedCount = 0;
    let deduplicatedCount = 0;
    let clientInconsistenciesCount = 0;
    let freelancerInconsistenciesCount = 0;
    let adminInconsistenciesCount = 0;

    let freelancerModel: Model<any>;
    let clientModel: Model<any>;
    let adminModel: Model<any>;
    try {
      freelancerModel = this.connection.model('FreelancerProfile');
      clientModel = this.connection.model('ClientProfile');
      adminModel = this.connection.model('AdminProfile');
    } catch {
      this.logger.warn('Profile schemas not fully registered, skipping profile integrity check.');
      return;
    }

    const allowedRoles = new Set<string>(Object.values(Role));

    for (const user of users) {
      let isModified = false;
      const rawRoles = ((user.roles || []) as string[]).filter((r) => allowedRoles.has(r));
      const updatePayload: any = {};

      if (rawRoles.length !== (user.roles || []).length) {
        isModified = true;
      }

      // A. Ensure 'USER' base role is present
      if (!rawRoles.includes(Role.USER)) {
        rawRoles.push(Role.USER);
        isModified = true;
        userAddedCount++;
      }

      // B. Deduplicate roles array
      const deduplicatedRoles = Array.from(new Set(rawRoles)) as Role[];
      if (deduplicatedRoles.length !== (user.roles || []).length || isModified) {
        updatePayload.roles = deduplicatedRoles;
        isModified = true;
        deduplicatedCount++;
      }

      if (isModified) {
        await this.userModel.updateOne({ _id: user._id }, { $set: updatePayload }).exec();
      }

      // C. Validate Client role ↔ ClientProfile consistency
      if (deduplicatedRoles.includes(Role.CLIENT)) {
        const clientProfile = await clientModel.findOne({ userId: user._id }).lean().exec();
        if (!clientProfile) {
          this.logger.warn(`User ${user._id} has CLIENT role but missing ClientProfile. Creating placeholder...`);
          await clientModel.create({
            userId: user._id,
            companyName: `${user.firstName || 'Client'}'s Company`,
            onboarding: { profileComplete: false },
          });
          clientInconsistenciesCount++;
        }
      }

      // D. Validate Freelancer role ↔ FreelancerProfile consistency
      if (deduplicatedRoles.includes(Role.FREELANCER)) {
        const profile = await freelancerModel.findOne({ userId: user._id }).lean().exec();
        if (!profile) {
          this.logger.warn(`User ${user._id} has FREELANCER role but missing FreelancerProfile. Creating placeholder...`);
          await freelancerModel.create({
            userId: user._id,
            onboarding: {
              profileComplete: false,
              gigCreated: false,
              firstOrderCompleted: false,
            },
          });
          freelancerInconsistenciesCount++;
        }
      }

      // E. Validate Admin/SuperAdmin role ↔ AdminProfile consistency
      if (deduplicatedRoles.includes(Role.ADMIN) || deduplicatedRoles.includes(Role.SUPER_ADMIN)) {
        const adminProfile = await adminModel.findOne({ userId: user._id }).lean().exec();
        if (!adminProfile) {
          const isSuperAdmin = deduplicatedRoles.includes(Role.SUPER_ADMIN);
          this.logger.warn(`User ${user._id} has ADMIN role but missing AdminProfile. Creating placeholder...`);
          await adminModel.create({
            userId: user._id,
            displayName: [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || 'Admin',
            title: isSuperAdmin ? 'Super Administrator' : 'Platform Administrator',
            isSuperAdmin,
            isActive: true,
          });
          adminInconsistenciesCount++;
        }
      }
    }

    this.logger.log(
      `Migration Summary: Added 'USER' to ${userAddedCount} users, deduplicated/cleaned ${deduplicatedCount}, created ${clientInconsistenciesCount} ClientProfiles, ${freelancerInconsistenciesCount} FreelancerProfiles, ${adminInconsistenciesCount} AdminProfiles.`,
    );
  }
}
