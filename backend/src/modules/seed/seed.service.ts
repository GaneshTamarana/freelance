import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import {
  AdminProfile,
  AdminProfileDocument,
} from '../../database/schemas/admin-profile.schema.js';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { blindIndex } from '../../shared/utils/encryption.util.js';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(AdminProfile.name)
    private adminProfileModel: Model<AdminProfileDocument>,
    private configService: ConfigService,
  ) { }

  async onModuleInit() {
    await this.seedAdmin();
  }

  private async seedAdmin() {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    const adminPass = this.configService.get<string>('ADMIN_PASSWORD');

    if (!adminEmail || !adminPass) {
      console.log(
        'Skipping Super Admin seeding: ADMIN_EMAIL or ADMIN_PASSWORD not set in environment.',
      );
      return;
    }

    console.log(`Checking for super admin account: ${adminEmail}`);
    const adminExists = await this.userModel.findOne({
      emailHash: blindIndex(adminEmail),
    });

    if (!adminExists) {
      console.log('Super Admin account not found. Seeding...');
      const hashedPassword = await bcrypt.hash(adminPass, 10);
      const admin = new this.userModel({
        firstName: 'Super',
        lastName: 'Admin',
        email: adminEmail,
        password: hashedPassword,
        roles: ['SUPER_ADMIN'],
      });
      await admin.save();
      await this.ensureAdminProfile(admin._id, true);
      console.log(`Super Admin account seeded successfully: ${adminEmail}`);
    } else {
      console.log(`Super Admin account already exists: ${adminExists.email}`);
      // Ensure the role is SUPER_ADMIN (in case it was manually registered or role changed)
      if (!adminExists.roles.includes('SUPER_ADMIN')) {
        console.log('Updating role to SUPER_ADMIN for existing user...');
        adminExists.roles = ['SUPER_ADMIN'];
        await adminExists.save();
        console.log('Role updated to SUPER_ADMIN successfully.');
      }
      await this.ensureAdminProfile(adminExists._id, true);
    }
  }

  private async ensureAdminProfile(userId: any, isSuperAdmin: boolean) {
    await this.adminProfileModel.findOneAndUpdate(
      { userId },
      {
        $setOnInsert: {
          userId,
          displayName: isSuperAdmin ? 'Super Admin' : 'Admin',
          title: isSuperAdmin ? 'Super Administrator' : 'Platform Administrator',
          department: 'Operations',
          isSuperAdmin,
          isActive: true,
        },
      },
      { upsert: true },
    );
  }
}
