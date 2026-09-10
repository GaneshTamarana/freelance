import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import type { Connection } from 'mongoose';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import twilio from 'twilio';
import { blindIndex } from '../../shared/utils/encryption.util.js';
import { ResilientSessionService } from '../../infrastructure/redis/resilient-session.service.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { randomBytes } from 'crypto';
import {
  UserActivity,
  UserActivityDocument,
} from '../../database/schemas/user-activity.schema.js';
import {
  UserPreferences,
  UserPreferencesDocument,
} from '../../database/schemas/user-preferences.schema.js';
import {
  UserSession,
  UserSessionDocument,
} from '../../database/schemas/user-session.schema.js';
import { EmailService } from '../../infrastructure/mail/email.service.js';
import { Role } from '../../common/enums/role.enum.js';

@Injectable()
export class AuthService {
  private twilioClient?: any;
  private verifyServiceSid?: string;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(UserPreferences.name)
    private preferencesModel: Model<UserPreferencesDocument>,
    @InjectModel(UserActivity.name)
    private activityModel: Model<UserActivityDocument>,
    @InjectModel(UserSession.name)
    private sessionModel: Model<UserSessionDocument>,
    private configService: ConfigService,
    private jwtService: JwtService,
    private sessionService: ResilientSessionService,
    private redisService: RedisService,
    private emailService: EmailService,
    @InjectConnection() private connection: mongoose.Connection,
  ) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    const verifySid = this.configService.get<string>(
      'TWILIO_VERIFY_SERVICE_SID',
    );

    if (accountSid && authToken && verifySid) {
      this.twilioClient = twilio(accountSid, authToken);
      this.verifyServiceSid = verifySid;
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

  private formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+')) return cleaned;
    if (cleaned.length === 10) return `+91${cleaned}`;
    return `+${cleaned}`;
  }

  private deriveDeviceName(userAgent: string): string {
    if (!userAgent || userAgent === 'Unknown') return 'Unknown Device';

    // OS detection
    let os = 'Unknown OS';
    if (/Windows NT/i.test(userAgent)) os = 'Windows';
    else if (/Macintosh|Mac OS X/i.test(userAgent)) os = 'macOS';
    else if (/Linux/i.test(userAgent) && !/Android/i.test(userAgent)) os = 'Linux';
    else if (/Android/i.test(userAgent)) os = 'Android';
    else if (/iPhone|iPad|iPod/i.test(userAgent)) os = 'iOS';

    // Browser detection
    let browser = 'Browser';
    if (/Edg\//i.test(userAgent)) browser = 'Edge';
    else if (/OPR\/|Opera/i.test(userAgent)) browser = 'Opera';
    else if (/Chrome\/[0-9]/i.test(userAgent) && !/Chromium/i.test(userAgent)) browser = 'Chrome';
    else if (/Firefox\/[0-9]/i.test(userAgent)) browser = 'Firefox';
    else if (/Safari\/[0-9]/i.test(userAgent) && !/Chrome/i.test(userAgent)) browser = 'Safari';
    else if (/MSIE|Trident/i.test(userAgent)) browser = 'Internet Explorer';

    return `${browser} on ${os}`;
  }

  async validateUser(email: string, pass: string): Promise<any> {
    const hash = blindIndex(email);
    console.log(`[AuthDebug] Login attempt for: ${email}`);
    console.log(`[AuthDebug] Generated hash: ${hash}`);

    const user = await this.userModel
      .findOne({ emailHash: hash })
      .select('+password +email');

    if (!user) {
      console.log(`[AuthDebug] No user found with this email hash.`);
      return null;
    }

    console.log(
      `[AuthDebug] User found. Hashed password in DB: ${user.password ? 'Exists' : 'MISSING'}`,
    );

    const isPasswordMatch = user.password
      ? await bcrypt.compare(pass, user.password)
      : false;
    console.log(`[AuthDebug] Password match: ${isPasswordMatch}`);

    if (isPasswordMatch) {
      const { password, ...result } = user.toObject();
      return result;
    }
    return null;
  }

  async login(user: any, userAgent: string = 'Unknown', ip: string = 'Unknown') {
    const primaryRole = this.getPrimaryRole(user.roles);

    const payload = {
      email: user.email,
      sub: (user._id || user.id).toString(),
      role: primaryRole,
      roles: user.roles || [Role.USER],
      firstName: user.firstName,
      lastName: user.lastName,
      avatar: user.avatar,
    };

    if (!user.username) {
      const setupToken = this.jwtService.sign(
        { ...payload, isSetupToken: true, username: user.username },
        { expiresIn: '15m' },
      );
      return {
        requiresProfileSetup: true,
        setupToken,
        user: {
          id: user._id || user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: primaryRole,
          roles: user.roles || [],
          avatar: user.avatar,
          phoneNumber: user.phoneNumber ?? null,
          hasGoogleId: !!user.googleId,
        },
      };
    }

    const access_token = this.jwtService.sign(payload);

    // Derive a human-readable device name from User-Agent
    const deviceName = this.deriveDeviceName(userAgent);

    // 1. Upsert session in MongoDB: one row per (userId, userAgent).
    //    On re-login from the same browser/device we update lastActive + sessionId
    //    instead of inserting a new duplicate row.
    const sessionId = randomBytes(16).toString('hex');
    try {
      await this.sessionModel.findOneAndUpdate(
        // Match key: same user + same browser/client
        {
          userId: new Types.ObjectId(payload.sub),
          userAgent,
        },
        // Fields to set/update
        {
          $set: {
            sessionId,
            deviceName,
            ip,
            lastActive: new Date(),
          },
          $setOnInsert: {
            userId: new Types.ObjectId(payload.sub),
            userAgent,
          },
        },
        // upsert: create if not exists, return the updated doc
        { upsert: true, new: true },
      );
    } catch (err: any) {
      console.error('Failed to record MongoDB session:', err.message);
      throw new InternalServerErrorException(
        'Authentication failed due to internal error',
      );
    }

    // 2. Save resilient session in Redis for auth performance
    try {
      await this.sessionService.saveSession(payload.sub, {
        userId: payload.sub,
        email: user.email,
        role: primaryRole,
        roles: user.roles,
        loginAt: new Date(),
        ip: 'stub-ip',
      });
    } catch (err: any) {
      console.error('Failed to save resilient session:', err.message);
      throw new InternalServerErrorException(
        'Authentication failed due to internal error',
      );
    }

    return {
      access_token,
      sessionId,
      user: {
        id: user._id || user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: primaryRole,
        roles: user.roles || [],
        avatar: user.avatar,
      },
    };
  }

  async checkUsernameAvailability(
    username: string,
  ): Promise<{ available: boolean }> {
    if (!username || username.trim().length < 3) {
      throw new BadRequestException('Username must be at least 3 characters');
    }
    const normalized = username.toLowerCase().trim();
    if (!/^[a-z0-9_]+$/.test(normalized)) {
      throw new BadRequestException(
        'Username can only contain lowercase letters, numbers, and underscores',
      );
    }
    const existing = await this.userModel.findOne({ username: normalized });
    return { available: !existing };
  }

  async completeProfileSetup(
    userId: string,
    data: {
      username: string;
      phoneNumber?: string;
      gender?: string;
      dob?: string;
    },
  ) {
    if (!data.username || data.username.trim().length < 3) {
      throw new BadRequestException(
        'Username is required and must be at least 3 characters',
      );
    }

    const normalized = data.username.toLowerCase().trim();
    if (!/^[a-z0-9_]+$/.test(normalized)) {
      throw new BadRequestException(
        'Username can only contain lowercase letters, numbers, and underscores',
      );
    }

    // Check if username is taken by someone else
    const existingWithUsername = await this.userModel.findOne({
      username: normalized,
    });
    if (existingWithUsername && existingWithUsername._id.toString() !== userId) {
      throw new ConflictException('Username is already taken');
    }

    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    const primaryRole = this.getPrimaryRole(user.roles);

    user.username = normalized;
    if (data.gender) user.gender = data.gender;
    if (data.dob) user.dob = data.dob;
    if (data.phoneNumber && !user.phoneNumber) {
      user.phoneNumber = data.phoneNumber;
    }

    try {
      await user.save();
    } catch (err: any) {
      if (err.code === 11000) {
        throw new ConflictException(
          'Username is already taken. Please choose another.',
        );
      }
      throw err;
    }

    const payload = {
      email: user.email,
      sub: user._id.toString(),
      role: primaryRole,
      roles: user.roles || [primaryRole],
      firstName: user.firstName,
      lastName: user.lastName,
    };

    const access_token = this.jwtService.sign(payload);

    try {
      await this.sessionService.saveSession(payload.sub, {
        email: user.email,
        role: primaryRole,
        loginAt: new Date(),
        ip: 'stub-ip',
      });
    } catch (err: any) {
      console.error('Failed to save session after profile setup:', err.message);
      throw new InternalServerErrorException(
        'Profile setup failed due to internal error',
      );
    }

    return {
      access_token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        role: primaryRole,
        avatar: user.avatar,
      },
    };
  }

  async register(userDetails: any) {
    const existingUser = await this.userModel.findOne({
      emailHash: blindIndex(userDetails.email),
    });

    if (existingUser) {
      // Check if they have completed freelancer onboarding
      const hasFreelancer =
        existingUser.roles?.includes(Role.FREELANCER) ||
        existingUser.roles?.includes('FREELANCER' as any);

      if (!hasFreelancer) {
        // Account exists but onboarding incomplete — prompt to sign in and resume
        throw new BadRequestException({
          statusCode: 400,
          message: 'ACCOUNT_EXISTS',
          onboardingCompleted: false,
          nextAction: 'LOGIN_AND_RESUME',
        });
      }

      throw new ConflictException('Email already exists');
    }

    if (userDetails.username) {
      const normalized = userDetails.username.toLowerCase().trim();
      if (!/^[a-z0-9_]+$/.test(normalized)) {
        throw new BadRequestException(
          'Username can only contain lowercase letters, numbers, and underscores',
        );
      }
      const existingUsername = await this.userModel.findOne({
        username: normalized,
      });
      if (existingUsername) {
        throw new ConflictException('Username is already taken');
      }
      userDetails.username = normalized;
    }

    const hashedPassword = await bcrypt.hash(userDetails.password, 10);

    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const newUser = new this.userModel({
        ...userDetails,
        password: hashedPassword,
        roles: [Role.USER],
      });

      const savedUser = await newUser.save({ session });

      // Initialize decoupled records atomically
      await this.preferencesModel.create([{ userId: savedUser._id }], {
        session,
      });
      await this.activityModel.create([{ userId: savedUser._id }], { session });

      await session.commitTransaction();
      return savedUser;
    } catch (err: any) {
      await session.abortTransaction();
      if (err.code === 11000 && err.message.includes('username')) {
        throw new ConflictException(
          'A user with a similar username already exists. Please contact support or try a different email.',
        );
      }
      throw err;
    } finally {
      session.endSession();
    }
  }

  async socialLogin(profile: any) {
    let user = await this.userModel
      .findOne({
        emailHash: blindIndex(profile.email),
      })
      .select('+email +googleId +googleIdHash');

    if (!user) {
      const session = await this.connection.startSession();
      session.startTransaction();

      try {
        const newUser = new this.userModel({
          firstName: profile.firstName,
          lastName: profile.lastName || ' ',
          email: profile.email,
          googleId: profile.googleId,
          avatar: profile.avatar,
          roles: [Role.USER],
        });

        const savedUser = await newUser.save({ session });
        await this.preferencesModel.create([{ userId: savedUser._id }], {
          session,
        });
        await this.activityModel.create([{ userId: savedUser._id }], {
          session,
        });

        await session.commitTransaction();
        user = savedUser;
      } catch (err: any) {
        await session.abortTransaction();
        if (err.code === 11000 && err.message.includes('username')) {
          throw new ConflictException(
            'Could not create profile due to username collision. Please try again.',
          );
        }
        throw err;
      } finally {
        session.endSession();
      }
    } else if (!user.googleIdHash) {
      const session = await this.connection.startSession();
      session.startTransaction();

      try {
        user.googleId = profile.googleId;
        if (!user.avatar) user.avatar = profile.avatar;

        await user.save({ session });

        const prefExists = await this.preferencesModel
          .findOne({ userId: user._id })
          .session(session);
        if (!prefExists) {
          await this.preferencesModel.create([{ userId: user._id }], {
            session,
          });
        }

        const actExists = await this.activityModel
          .findOne({ userId: user._id })
          .session(session);
        if (!actExists) {
          await this.activityModel.create([{ userId: user._id }], { session });
        }

        await session.commitTransaction();
      } catch (err: any) {
        await session.abortTransaction();
        if (err.code === 11000 && err.message.includes('username')) {
          throw new ConflictException(
            'Could not update profile due to username collision.',
          );
        }
        throw err;
      } finally {
        session.endSession();
      }
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ emailHash: blindIndex(email) });
  }

  async sendOtp(phone: string) {
    console.log('AuthService: sendOtp called with phone:', phone);
    if (!phone || phone.length < 10) {
      throw new UnauthorizedException(
        'Please enter a valid 10-digit mobile number',
      );
    }

    const formattedPhone = this.formatPhoneNumber(phone);
    const { twilioClient, verifyServiceSid } = this;
    const useDummyTwilio =
      String(this.configService.get('USE_DUMMY_TWILIO')) === 'true' ||
      process.env.USE_DUMMY_TWILIO === 'true';

    if (useDummyTwilio || !twilioClient || !verifyServiceSid) {
      console.log(
        `Twilio not configured or using dummy. Stub OTP for ${formattedPhone}`,
      );
      return { success: true, message: 'OTP sent (Stub)' };
    }

    try {
      console.log(`[Twilio] Attempting to send real SMS verification to: ${formattedPhone}`);
      const verification = await twilioClient.verify.v2
        .services(verifyServiceSid)
        .verifications.create({ to: formattedPhone, channel: 'sms' });
      console.log(`[Twilio] SMS verification sent successfully. SID: ${verification.sid}`);
      return { success: true, message: 'OTP sent successfully via Twilio' };
    } catch (error: any) {
      if (error.code === 21211) {
        throw new UnauthorizedException('The phone number is invalid');
      }

      console.warn(`[Twilio] Failed to send SMS via Twilio: ${error.message || error}. Falling back to console OTP.`);

      const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const key = `phone_otp:${formattedPhone}`;
      await this.redisService.set(key, generatedOtp, 300);

      console.log(`\n======================================================================`);
      console.log(`🔑 [AUTH PHONE OTP] Phone: ${formattedPhone} | VERIFICATION CODE: ${generatedOtp}`);
      console.log(`======================================================================\n`);

      return { success: true, message: 'OTP sent successfully (to console)' };
    }
  }

  async verifyPreLogin(phone: string, otp: string) {
    if (!otp || otp.length < 4)
      throw new UnauthorizedException('Please enter a valid OTP');
    const formattedPhone = this.formatPhoneNumber(phone);
    const { twilioClient, verifyServiceSid } = this;
    const useDummyTwilio =
      String(this.configService.get('USE_DUMMY_TWILIO')) === 'true' ||
      process.env.USE_DUMMY_TWILIO === 'true';

    if (useDummyTwilio || !twilioClient || !verifyServiceSid) {
      console.log(
        `Twilio not configured or using dummy. Stub verification for ${formattedPhone}`,
      );
      if (useDummyTwilio && otp !== '1234') {
        return {
          success: false,
          error: 'Invalid OTP. Please try again.',
        };
      }
      const user = await this.userModel.findOne({
        phoneHash: blindIndex(formattedPhone),
      });
      return {
        success: true,
        verified: true,
        userExists: !!user,
      };
    }

    try {
      // 1. First check local Redis (for local console dev override)
      const key = `phone_otp:${formattedPhone}`;
      const storedOtp = await this.redisService.get(key);

      if (storedOtp && storedOtp === otp) {
        await this.redisService.del(key);
        const user = await this.userModel
          .findOne({ phoneHash: blindIndex(formattedPhone) })
          .select('+phoneNumber');
        return { success: true, verified: true, userExists: !!user };
      }

      // 2. Otherwise, check with Twilio
      const verification = await twilioClient.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({ to: formattedPhone, code: otp });

      if (verification.status !== 'approved') {
        return {
          success: false,
          error: 'Invalid or expired OTP. Please try again.',
        };
      }

      await this.redisService.del(key);

      const user = await this.userModel
        .findOne({ phoneHash: blindIndex(formattedPhone) })
        .select('+phoneNumber');
      return { success: true, verified: true, userExists: !!user };
    } catch (error) {
      console.error('Twilio Verify OTP Error:', error);
      throw new UnauthorizedException(
        'Invalid OTP or verification session expired',
      );
    }
  }

  async sendEmailOtp(email: string) {
    console.log('AuthService: sendEmailOtp called with email:', email);
    if (!email || !email.includes('@')) {
      throw new BadRequestException('Please enter a valid email address');
    }

    const formattedEmail = email.toLowerCase().trim();

    // Generate OTP
    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const key = `email_otp:${formattedEmail}`;

    // Store in Redis for 5 minutes (300 seconds)
    await this.redisService.set(key, generatedOtp, 300);

    console.log(`\n================================`);
    console.log(`[DEV OTP] Email: ${formattedEmail} | OTP: ${generatedOtp}`);
    console.log(`================================\n`);

    try {
      await this.emailService.sendOtpEmail(formattedEmail, generatedOtp);
      return { success: true, message: 'OTP sent successfully to email' };
    } catch (error) {
      console.error('Failed to send email OTP', error);
      // Even if email fails to send (e.g. SMTP issues in dev), we can still return success
      // since it's printed to the console anyway.
      return { success: true, message: 'OTP generated (check console)' };
    }
  }

  async verifyEmailOtp(email: string, otp: string) {
    if (!otp || otp.length < 4) {
      throw new UnauthorizedException('Please enter a valid OTP');
    }
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const formattedEmail = email.toLowerCase().trim();
    const key = `email_otp:${formattedEmail}`;

    try {
      const storedOtp = await this.redisService.get(key);

      if (!storedOtp || storedOtp !== otp) {
        return {
          success: false,
          error: 'Invalid or expired OTP. Please try again.',
        };
      }

      await this.redisService.del(key);

      const user = await this.userModel.findOne({
        emailHash: blindIndex(formattedEmail),
      });

      return { success: true, verified: true, userExists: !!user };
    } catch (error) {
      console.error('Email Verify OTP Error:', error);
      throw new UnauthorizedException('Invalid OTP or verification session expired');
    }
  }

  async generatePaymentRedirectToken(userId: string): Promise<string> {
    const token = randomBytes(32).toString('hex');
    const key = `payment_redirect:${token}`;
    await this.redisService.set(key, userId, 300);
    return token;
  }

  async exchangePaymentRedirectToken(token: string): Promise<any> {
    const key = `payment_redirect:${token}`;
    const userId = await this.redisService.get(key);
    if (!userId)
      throw new UnauthorizedException(
        'Invalid or expired payment redirect token',
      );
    await this.redisService.del(key);
    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    return this.login(user);
  }

  async forgotPassword(email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const user = await this.findByEmail(email);
    if (!user) {
      // Return success even if user not found to prevent email enumeration
      return {
        success: true,
        message:
          'If an account exists with that email, a password reset link has been sent.',
      };
    }

    const token = randomBytes(32).toString('hex');
    const key = `password_reset:${token}`;
    // Store token in redis with 15 mins (900 seconds) expiry
    await this.redisService.set(key, user._id.toString(), 900);

    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await this.emailService.sendPasswordResetEmail(
        email,
        user.firstName || 'User',
        resetLink,
      );
    } catch (err: any) {
      console.error('Failed to send password reset email:', err);
    }

    console.log(`[Auth] Password reset link for ${email}: ${resetLink}`);

    return {
      success: true,
      message:
        'If an account exists with that email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    if (!token || !newPassword) {
      throw new BadRequestException('Token and new password are required');
    }

    const key = `password_reset:${token}`;
    const userId = await this.redisService.get(key);

    if (!userId) {
      throw new UnauthorizedException(
        'Invalid or expired password reset token',
      );
    }

    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    // Delete token after successful reset
    await this.redisService.del(key);

    return { success: true, message: 'Password has been successfully reset' };
  }
}
