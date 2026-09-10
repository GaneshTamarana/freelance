export class ClientProfileSummaryDto {
  user: {
    _id: string;
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatar?: string;
    bannerUrl?: string;
    professionalHeadline?: string;
    location?: string;
    roles: string[];
  };
  clientProfile: {
    companyName?: string;
    companyWebsite?: string;
    companyLogo?: string;
    industry?: string;
    aboutCompany?: string;
    gstin?: string;
    pan?: string;
    billingAddress?: string;
    savedPayment?: string;
    isVerifiedEmployer: boolean;
    employerVerificationStatus: string;
    totalProjectsPosted: number;
    totalSpent: number;
    completedProjects: number;
    onboarding: { profileComplete: boolean };
  } | null;
  clientStats: any;
  socialCounts: {
    followers: number;
    following: number;
  };
}

import { IsOptional, IsString, IsArray } from 'class-validator';

export class UpdateClientProfileDto {
  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  companyWebsite?: string;

  @IsOptional()
  @IsString()
  companyLogo?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  aboutCompany?: string;

  @IsOptional()
  @IsString()
  gstin?: string;

  @IsOptional()
  @IsString()
  pan?: string;

  @IsOptional()
  @IsString()
  billingAddress?: string;

  @IsOptional()
  @IsString()
  savedPayment?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  workingHoursStart?: string;

  @IsOptional()
  @IsString()
  workingHoursEnd?: string;

  @IsOptional()
  @IsString()
  workingDays?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  communicationMethods?: string[];

  @IsOptional()
  @IsString()
  meetingAvailability?: string;

  @IsOptional()
  @IsString()
  contractType?: string;

  @IsOptional()
  @IsString()
  preferredResponseTime?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  whyFreelancersLove?: string[];

  @IsOptional()
  @IsString()
  preferredFreelancerLevel?: string;

  @IsOptional()
  @IsString()
  budgetRange?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredSkills?: string[];

  @IsOptional()
  @IsString()
  profileVisibility?: string;

  @IsOptional()
  @IsString()
  portfolioVisibility?: string;

  @IsOptional()
  showEmail?: boolean;

  @IsOptional()
  showPhone?: boolean;

  @IsOptional()
  showOnline?: boolean;

  @IsOptional()
  socialLinks?: any;

  @IsOptional()
  privacySettings?: any;

  @IsOptional()
  @IsArray()
  blockedUsers?: string[];
}
