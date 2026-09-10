import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, isValidObjectId, Types } from 'mongoose';
import sanitizeHtml from 'sanitize-html';
import { User, UserDocument } from '../../database/schemas/user.schema.js';
import { UserPreferences, UserPreferencesDocument } from '../../database/schemas/user-preferences.schema.js';
import { CloudinaryService } from '../../infrastructure/storage/cloudinary.service.js';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { blindIndex } from '../../shared/utils/encryption.util.js';
import { SuggestionsService } from '../social/suggestions.service.js';
import { UpdateMainProfileDto } from './dto/main-profile.dto.js';

@Injectable()
export class MainProfileService {
  private readonly logger = new Logger(MainProfileService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreferences.name)
    private readonly preferencesModel: Model<UserPreferencesDocument>,
    private readonly cloudinaryService: CloudinaryService,
    private readonly redisService: RedisService,
    private readonly suggestionsService: SuggestionsService,
  ) {}

  async getMyProfile(userId: string): Promise<UserDocument> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID format');
    }
    const user = await this.userModel.findById(userId).select('+email +phoneNumber');
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async getPublicProfile(userId: string): Promise<UserDocument> {
    if (!isValidObjectId(userId)) {
      throw new BadRequestException('Invalid user ID format');
    }
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(
    id: any,
    updateData: UpdateMainProfileDto,
    avatarBuffer?: Buffer | null,
    bannerBuffer?: Buffer | null,
  ): Promise<UserDocument> {
    const cleanId = (id && typeof id === 'object' && id.buffer && Buffer.isBuffer(id.buffer))
      ? id.buffer.toString('hex')
      : (id?._id || id?.id || id || '').toString();

    if (!isValidObjectId(cleanId)) {
      throw new BadRequestException('Invalid user ID format');
    }
    const user = await this.userModel.findById(cleanId).select('+email +phoneNumber');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent role elevation
    delete (updateData as any).roles;
    delete (updateData as any).role;

    // Validate display names
    if (updateData.firstName !== undefined) {
      if (updateData.firstName.trim() === '') {
        throw new BadRequestException('First name cannot be empty');
      }
      if (updateData.firstName.length > 50) {
        throw new BadRequestException('First name cannot exceed 50 characters');
      }
    }
    if (updateData.lastName !== undefined && updateData.lastName.trim() !== '') {
      if (updateData.lastName.length > 50) {
        throw new BadRequestException('Last name cannot exceed 50 characters');
      }
    }
    const ud = updateData as any;
    if (ud.name !== undefined) {
      if (ud.name.trim() === '') {
        throw new BadRequestException('Name cannot be empty');
      }
      if (ud.name.length > 100) {
        throw new BadRequestException('Name cannot exceed 100 characters');
      }
    }

    // Validate bio and headline length limits
    if (updateData.bio && updateData.bio.length > 10000) {
      throw new BadRequestException('Bio cannot exceed 10000 characters');
    }
    if (updateData.professionalHeadline && updateData.professionalHeadline.length > 100) {
      throw new BadRequestException('Professional headline cannot exceed 100 characters');
    }

    // Helper to validate URLs
    const isValidUrl = (urlStr: string): boolean => {
      try {
        const urlToTest = urlStr.startsWith('http://') || urlStr.startsWith('https://')
          ? urlStr
          : `http://${urlStr}`;
        const parsed = new URL(urlToTest);
        return parsed.hostname.includes('.') || parsed.hostname === 'localhost';
      } catch (e) {
        return false;
      }
    };

    // Validate URL formats
    if (ud.website) {
      if (!isValidUrl(ud.website)) {
        throw new BadRequestException('Invalid website URL format');
      }
    }
    if (ud.employerData?.companyWebsite) {
      if (!isValidUrl(ud.employerData.companyWebsite)) {
        throw new BadRequestException('Invalid company website URL format');
      }
    }

    let socialLinksParsed: any = undefined;
    if (ud.socialLinks !== undefined) {
      try {
        socialLinksParsed = typeof ud.socialLinks === 'string'
          ? JSON.parse(ud.socialLinks)
          : ud.socialLinks;
      } catch (e) {
        throw new BadRequestException('Invalid socialLinks JSON format');
      }

      if (socialLinksParsed && typeof socialLinksParsed === 'object') {
        const allowedSocialKeys = [
          'github',
          'linkedin',
          'twitter',
          'facebook',
          'instagram',
          'dribbble',
          'behance',
          'youtube',
          'website',
          'personal website'
        ];
        for (const [key, val] of Object.entries(socialLinksParsed)) {
          if (!allowedSocialKeys.includes(key)) {
            throw new BadRequestException(`Invalid social link key: ${key}`);
          }
          if (val && typeof val === 'string') {
            const trimmed = val.trim();
            // Accept either a valid handle (@username or username) or a full valid URL
            const isHandle = /^@?[a-zA-Z0-9_.-]+$/.test(trimmed);
            if (!isHandle && !isValidUrl(trimmed)) {
              throw new BadRequestException(`Invalid ${key} URL or handle format`);
            }
          }
        }
      } else if (socialLinksParsed !== null && socialLinksParsed !== '') {
        throw new BadRequestException('socialLinks must be an object');
      }
    }

    // Sanitize text fields - strip HTML/script tags to prevent XSS
    const sanitize = (str: string) =>
      sanitizeHtml(str, { allowedTags: [], allowedAttributes: {} }).slice(
        0,
        10000,
      );
    const sanitizeHeadline = (str: string) =>
      sanitizeHtml(str, { allowedTags: [], allowedAttributes: {} }).slice(
        0,
        100,
      );

    // Handle text fields
    if (updateData.firstName) user.firstName = updateData.firstName;
    if (updateData.lastName !== undefined) user.lastName = updateData.lastName;

    if (updateData.username && updateData.username !== user.username) {
      const existingUser = await this.userModel.findOne({ username: updateData.username.toLowerCase() });
      if (existingUser && existingUser._id.toString() !== id) {
        throw new BadRequestException('Username is already taken');
      }
      user.username = updateData.username.toLowerCase();
    }

    if (updateData.dob) user.dob = updateData.dob;
    if (updateData.gender) user.gender = updateData.gender;
    if (updateData.address) user.address = updateData.address;
    if (updateData.city) user.city = updateData.city;
    if (updateData.state) user.state = updateData.state;
    if (updateData.pinCode) user.pinCode = updateData.pinCode;
    if (updateData.bio !== undefined) user.bio = sanitize(updateData.bio);
    if (updateData.professionalHeadline !== undefined)
      user.professionalHeadline = sanitizeHeadline(
        updateData.professionalHeadline,
      );

    // Handle Preferences & Settings (Decoupled)
    const prefUpdates: any = {};
    if (updateData.notificationPreferences)
      prefUpdates.notifications = updateData.notificationPreferences;
    if ((updateData as any).globalPreferences)
      prefUpdates.global = (updateData as any).globalPreferences;
    if ((updateData as any).privacySettings) {
      const parsedPrivacy =
        typeof (updateData as any).privacySettings === 'string'
          ? JSON.parse((updateData as any).privacySettings)
          : (updateData as any).privacySettings;
      prefUpdates.privacy = parsedPrivacy;
    }
    if ((updateData as any).aiPreferences)
      prefUpdates.ai = (updateData as any).aiPreferences;

    if (Object.keys(prefUpdates).length > 0) {
      await this.preferencesModel.updateOne(
        { userId: new Types.ObjectId(id) },
        { $set: prefUpdates },
        { upsert: true },
      );
    }

    // Handle Preferences & Settings
    if (updateData.notificationPreferences) {
      user.notificationPreferences = {
        ...user.notificationPreferences,
        ...updateData.notificationPreferences,
      };
    }
    if ((updateData as any).globalPreferences) {
      const incoming = (updateData as any).globalPreferences as Record<string, any>;

      // Bidirectional language↔preferredLanguage sync
      const CODE_TO_LABEL: Record<string, string> = {
        en: 'English (US)', de: 'German', hi: 'Hindi', te: 'Telugu',
        es: 'Spanish', fr: 'French', zh: 'Chinese (Simplified)',
        ja: 'Japanese', ar: 'Arabic', pt: 'Portuguese',
      };
      const LABEL_TO_CODE: Record<string, string> = Object.fromEntries(
        Object.entries(CODE_TO_LABEL).map(([k, v]) => [v, k]),
      );

      if (incoming.preferredLanguage && !incoming.language) {
        const label = CODE_TO_LABEL[incoming.preferredLanguage];
        if (label) incoming.language = label;
      } else if (incoming.language && !incoming.preferredLanguage) {
        const code = LABEL_TO_CODE[incoming.language];
        if (code) incoming.preferredLanguage = code;
      }

      user.globalPreferences = {
        ...user.globalPreferences,
        ...incoming,
      };
      user.markModified('globalPreferences');
    }
    if ((updateData as any).privacySettings) {
      const parsedPrivacy =
        typeof (updateData as any).privacySettings === 'string'
          ? JSON.parse((updateData as any).privacySettings)
          : (updateData as any).privacySettings;
      if (parsedPrivacy.profileVisibility && !['public', 'private'].includes(parsedPrivacy.profileVisibility)) {
        parsedPrivacy.profileVisibility = 'public';
      }
      const existingVisibility = user.privacySettings?.profileVisibility;
      const sanitizedExisting = existingVisibility && !['public', 'private'].includes(existingVisibility)
        ? { ...user.privacySettings, profileVisibility: 'public' }
        : user.privacySettings;
      user.privacySettings = {
        ...sanitizedExisting,
        ...parsedPrivacy,
      };
      user.markModified('privacySettings');
    } else {
      const existingVisibility = user.privacySettings?.profileVisibility;
      if (existingVisibility && !['public', 'private'].includes(existingVisibility)) {
        user.privacySettings = {
          ...user.privacySettings,
          profileVisibility: 'public',
        };
      }
    }
    if ((updateData as any).aiPreferences) {
      user.aiPreferences = {
        ...user.aiPreferences,
        ...(updateData as any).aiPreferences,
      };
    }
    if ((updateData as any).communicationPreferences) {
      (user as any).communicationPreferences = {
        ...(user as any).communicationPreferences,
        ...(updateData as any).communicationPreferences,
      };
    }
    if ((updateData as any).learningPreferences) {
      (user as any).learningPreferences = {
        ...(user as any).learningPreferences,
        ...(updateData as any).learningPreferences,
      };
    }
    if ((updateData as any).conferencingPreferences) {
      (user as any).conferencingPreferences = {
        ...(user as any).conferencingPreferences,
        ...(updateData as any).conferencingPreferences,
      };
    }

    // Handle name (full name) -> split into firstName/lastName
    if (ud.name) {
      const parts = ud.name.trim().split(/\s+/);
      user.firstName = parts[0] || '';
      user.lastName = parts.slice(1).join(' ') || '';
    }

    // Handle mobile -> phoneNumber
    if (ud.mobile) user.phoneNumber = ud.mobile;

    // Handle currentLocation -> location
    if (ud.currentLocation) user.location = ud.currentLocation;

    if (ud.location !== undefined) (user as any).location = ud.location;
    if (ud.website !== undefined) (user as any).website = ud.website;
    if (ud.bannerUrl !== undefined) (user as any).bannerUrl = ud.bannerUrl;
    if (ud.languages !== undefined) {
      const rawLangs = Array.isArray(ud.languages)
        ? ud.languages
        : JSON.parse(ud.languages);
      (user as any).languages = rawLangs.map((l: any) =>
        typeof l === 'string' ? { name: l, level: 'Fluent', progress: 90 } : l,
      );
    }
    if (ud.skills !== undefined) {
      const skills = Array.isArray(ud.skills)
        ? ud.skills
        : JSON.parse(ud.skills);
      user.candidateData = { ...user.candidateData, skills };
    }
    if (ud.experience !== undefined) {
      (user as any).experience = Array.isArray(ud.experience)
        ? ud.experience
        : JSON.parse(ud.experience);
    }
    if (ud.certifications !== undefined) {
      (user as any).certifications = Array.isArray(ud.certifications)
        ? ud.certifications
        : JSON.parse(ud.certifications);
    }
    if (ud.education !== undefined) {
      (user as any).education =
        typeof ud.education === 'string'
          ? JSON.parse(ud.education)
          : ud.education;
    }
    if (ud.interests !== undefined) {
      (user as any).interests = Array.isArray(ud.interests)
        ? ud.interests
        : JSON.parse(ud.interests);
    }
    if (socialLinksParsed !== undefined) {
      user.socialLinks = socialLinksParsed || {};
      user.markModified('socialLinks');
    }
    // Handle avatar URL when supplied as a plain string (pre-uploaded)
    if (ud.avatar && !avatarBuffer) user.avatar = ud.avatar;

    // Handle onboarding/job-seeker fields stored in candidateData
    if (ud.degree !== undefined)
      user.candidateData = { ...user.candidateData, degree: ud.degree };
    if (ud.university !== undefined)
      user.candidateData = { ...user.candidateData, university: ud.university };
    if (ud.fieldOfStudy !== undefined)
      user.candidateData = {
        ...user.candidateData,
        fieldOfStudy: ud.fieldOfStudy,
      };
    if (ud.graduationYear !== undefined)
      user.candidateData = {
        ...user.candidateData,
        graduationYear: ud.graduationYear,
      };
    if (ud.gpa !== undefined)
      user.candidateData = { ...user.candidateData, gpa: ud.gpa };
    if (ud.isFresher !== undefined)
      user.candidateData = {
        ...user.candidateData,
        isFresher: ud.isFresher === true || ud.isFresher === 'true',
      };
    if (ud.jobTitle !== undefined)
      user.candidateData = {
        ...user.candidateData,
        currentJobTitle: ud.jobTitle,
      };
    if (ud.company !== undefined)
      user.candidateData = {
        ...user.candidateData,
        currentCompany: ud.company,
      };
    if (ud.yearsOfExp !== undefined)
      user.candidateData = { ...user.candidateData, yearsOfExp: ud.yearsOfExp };
    if (ud.employmentType !== undefined)
      user.candidateData = {
        ...user.candidateData,
        employmentType: ud.employmentType,
      };
    if (ud.jobsPhoto !== undefined)
      user.candidateData = { ...user.candidateData, jobsPhoto: ud.jobsPhoto };
    if (ud.banner !== undefined)
      user.candidateData = { ...user.candidateData, banner: ud.banner };

    if (ud.preferredLocations !== undefined) {
      const locs = Array.isArray(ud.preferredLocations)
        ? ud.preferredLocations
        : JSON.parse(ud.preferredLocations);
      user.candidateData = { ...user.candidateData, preferredLocations: locs };
    }

    if (updateData.candidateData) {
      try {
        const candidate =
          typeof updateData.candidateData === 'string'
            ? JSON.parse(updateData.candidateData)
            : updateData.candidateData;
        user.candidateData = { ...user.candidateData, ...candidate };
        user.markModified('candidateData');
      } catch (e) {
        this.logger.error('Failed to parse candidateData:', e);
      }
    }

    // Allow updating email
    if (updateData.email && updateData.email !== user.email) {
      const cleanEmail = updateData.email.trim().toLowerCase();
      const existingUser = await this.userModel.findOne({ emailHash: blindIndex(cleanEmail) }).select('_id');
      if (existingUser && existingUser._id.toString() !== cleanId) {
        throw new BadRequestException('This email is already registered to another account');
      }
      user.email = cleanEmail;
      user.emailHash = blindIndex(cleanEmail);
    }

    // Allow updating phone number
    if (updateData.phoneNumber && updateData.phoneNumber !== user.phoneNumber) {
      const cleanPhone = updateData.phoneNumber.trim();
      const existingUser = await this.userModel.findOne({ phoneHash: blindIndex(cleanPhone) }).select('_id');
      if (existingUser && existingUser._id.toString() !== cleanId) {
        throw new BadRequestException('This phone number is already registered to another account');
      }
      user.phoneNumber = cleanPhone;
      user.phoneHash = blindIndex(cleanPhone);
    }

    // Cloudinary setup
    const hasCloudinaryConfig =
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET;

    const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
    const MAX_BANNER_SIZE = 5 * 1024 * 1024;

    if (avatarBuffer && avatarBuffer.length > MAX_AVATAR_SIZE) {
      throw new BadRequestException(
        `Avatar file too large. Maximum size is ${MAX_AVATAR_SIZE / 1024 / 1024}MB`,
      );
    }
    if (bannerBuffer && bannerBuffer.length > MAX_BANNER_SIZE) {
      throw new BadRequestException(
        `Banner file too large. Maximum size is ${MAX_BANNER_SIZE / 1024 / 1024}MB`,
      );
    }

    if (!hasCloudinaryConfig && (avatarBuffer || bannerBuffer)) {
      this.logger.warn(
        'MainProfileService: Cloudinary not configured - skipping uploads',
      );
    } else if (hasCloudinaryConfig) {
      const uploadTasks: Promise<any>[] = [];

      if (avatarBuffer) {
        uploadTasks.push(
          this.cloudinaryService
            .uploadImage(avatarBuffer, 'avatars')
            .then((res: any) => {
              user.avatar = res.secure_url;
            })
            .catch((err) =>
              this.logger.error(`Avatar upload failed: ${err.message}`),
            ),
        );
      }

      if (bannerBuffer) {
        uploadTasks.push(
          this.cloudinaryService
            .uploadImage(bannerBuffer, 'banners')
            .then((res: any) => {
              (user as any).bannerUrl = res.secure_url;
              user.candidateData = {
                ...user.candidateData,
                banner: res.secure_url,
              };
            })
            .catch((err) =>
              this.logger.error(`Banner upload failed: ${err.message}`),
            ),
        );
      }

      if (uploadTasks.length > 0) {
        await Promise.all(uploadTasks);
      }
    }

    if ((updateData as any).avatar === '') user.avatar = '';
    if ((updateData as any).bannerUrl === '') (user as any).bannerUrl = '';

    await user.save();

    // Cache invalidation
    await Promise.all([
      this.redisService.del(`user:profile:${id}`),
      user.emailHash
        ? this.redisService.del(`user:email:${user.emailHash}`)
        : Promise.resolve(),
      this.suggestionsService.invalidateCache(id),
    ]).catch((err) =>
      this.logger.error(`Cache invalidation failed: ${err.message}`),
    );

    return user;
  }
}
