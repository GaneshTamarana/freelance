import { IsString, IsOptional, MaxLength } from 'class-validator';

export class UpdateMainProfileDto {
  @IsString() @IsOptional() email?: string;
  @IsString() @IsOptional() firstName?: string;
  @IsString() @IsOptional() lastName?: string;
  @IsString() @IsOptional() username?: string;
  @IsString() @IsOptional() dob?: string;
  @IsString() @IsOptional() gender?: string;
  @IsString() @IsOptional() address?: string;
  @IsString() @IsOptional() city?: string;
  @IsString() @IsOptional() state?: string;
  @IsString() @IsOptional() pinCode?: string;
  @IsString() @IsOptional() bio?: string;
  @IsString() @IsOptional() @MaxLength(100) professionalHeadline?: string;
  @IsString() @IsOptional() website?: string;
  @IsString() @IsOptional() location?: string;
  
  @IsOptional() languages?: any;
  @IsOptional() skills?: any;
  @IsOptional() experience?: any;
  @IsOptional() certifications?: any;
  @IsOptional() education?: any;
  @IsOptional() interests?: any;
  @IsOptional() socialLinks?: any;
  @IsOptional() notificationPreferences?: any;
  @IsOptional() globalPreferences?: any;
  @IsOptional() privacySettings?: any;
  @IsOptional() aiPreferences?: any;
  @IsOptional() communicationPreferences?: any;
  @IsOptional() learningPreferences?: any;
  @IsOptional() conferencingPreferences?: any;
  
  @IsString() @IsOptional() mobile?: string;
  @IsString() @IsOptional() phoneNumber?: string;
  @IsString() @IsOptional() currentLocation?: string;
  @IsString() @IsOptional() name?: string;
  @IsOptional() candidateData?: any;
}
