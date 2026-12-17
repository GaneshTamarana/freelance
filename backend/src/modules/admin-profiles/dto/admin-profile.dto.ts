import { IsString, IsOptional, IsArray, IsBoolean, MaxLength } from 'class-validator';

export class UpdateAdminProfileDto {
  @IsString() @IsOptional() @MaxLength(120) displayName?: string;
  @IsString() @IsOptional() avatar?: string;
  @IsString() @IsOptional() @MaxLength(120) title?: string;
  @IsString() @IsOptional() @MaxLength(120) department?: string;
  @IsArray() @IsOptional() permissions?: string[];
  @IsArray() @IsOptional() assignedRegions?: string[];
  @IsString() @IsOptional() @MaxLength(1000) notes?: string;
  @IsBoolean() @IsOptional() isActive?: boolean;
}
