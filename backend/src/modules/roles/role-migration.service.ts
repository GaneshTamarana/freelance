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
        [
          { $set: { languages: ['$languages'] } }
        ] as any
      ).exec();

      await this.userModel.updateMany(
        { socialLinks: { $type: 'array' } } as any,
        { $set: { socialLinks: {} } } as any
      ).exec();
      this.logger.log('Healed legacy user documents (languages & socialLinks fields) in MongoDB.');
    } catch (e: any) {
      this.logger.warn(`Failed to auto-heal legacy user fields: ${e.message}`);
    }

    // 1. Fetch all users from database as plain objects to bypass Mongoose validation on corrupt legacy documents
    const users = await this.userModel.find({}).lean().exec();
    this.logger.log(`Scanning ${users.length} user records...`);

    let userAddedCount = 0;
    let deduplicatedCount = 0;
    let clientInconsistenciesCount = 0;
    let freelancerInconsistenciesCount = 0;

    // Resolve SellerProfile model dynamically to avoid circular imports
    let sellerModel: Model<any>;
    try {
      sellerModel = this.connection.model('SellerProfile');
    } catch (e) {
      this.logger.warn('SellerProfile schema not registered, skipping freelancer profile validation.');
      return;
    }

    for (const user of users) {
      let isModified = false;
      const rawRoles = (user.roles || []) as string[];
      const updatePayload: any = {};

      // A. Ensure 'USER' base role is present
      if (!rawRoles.includes(Role.USER)) {
        rawRoles.push(Role.USER);
        isModified = true;
        userAddedCount++;
      }

      // B. Deduplicate roles array
      const deduplicatedRoles = Array.from(new Set(rawRoles)) as Role[];
      if (deduplicatedRoles.length !== rawRoles.length) {
        updatePayload.roles = deduplicatedRoles;
        isModified = true;
        deduplicatedCount++;
      } else if (isModified) {
        updatePayload.roles = rawRoles;
      }

      // C. Validate Client/Recruiter role ↔ Profile (employerData) consistency
      const hasClientRole = deduplicatedRoles.includes(Role.CLIENT) || deduplicatedRoles.includes(Role.RECRUITER);
      if (hasClientRole) {
        if (!user.employerData || !user.employerData.companyName) {
          this.logger.warn(`Inconsistency found: User ${user._id} has CLIENT/RECRUITER role but missing employer details. Creating placeholder...`);
          updatePayload.employerData = {
            companyName: 'Incomplete Company Details',
            employerVerificationStatus: user.employerData?.employerVerificationStatus || 'PENDING',
            ...(user.employerData || {}),
          };
          isModified = true;
          clientInconsistenciesCount++;
        }
      }

      // Save user if modified using updateOne to bypass document validations
      if (isModified) {
        await this.userModel.updateOne({ _id: user._id }, { $set: updatePayload }).exec();
      }

      // D. Validate Freelancer role ↔ Profile (SellerProfile) consistency
      const hasFreelancerRole = deduplicatedRoles.includes(Role.FREELANCER);
      if (hasFreelancerRole) {
        const profile = await sellerModel.findOne({ userId: user._id }).lean().exec();
        if (!profile) {
          this.logger.warn(`Inconsistency found: User ${user._id} has FREELANCER role but missing SellerProfile. Creating placeholder...`);
          await sellerModel.create({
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
    }

    this.logger.log('Migration Summary:');
    this.logger.log(`- Base USER role assigned to: ${userAddedCount} users`);
    this.logger.log(`- Duplicate roles cleaned up for: ${deduplicatedCount} users`);
    this.logger.log(`- Client profile inconsistencies fixed: ${clientInconsistenciesCount}`);
    this.logger.log(`- Freelancer profile inconsistencies fixed: ${freelancerInconsistenciesCount}`);
  }
}
