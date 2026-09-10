import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import {
  ProjectStatus,
  ProjectType,
} from '../../../database/schemas/freelance-project.schema.js';

export class CreateProjectDto {
  @IsString() title: string;
  @IsString() description: string;
  @IsString() category: string;
  @IsString() @IsOptional() subCategory?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() skillsRequired?: string[];
  @IsNumber() @Min(0) @Max(10_000_000) budgetMin: number;
  @IsNumber() @Min(0) @Max(10_000_000) budgetMax: number;
  @IsEnum(ProjectType) @IsOptional() budgetType?: ProjectType;
  @IsNumber() @IsOptional() durationDays?: number;
  @IsNumber() @IsOptional() vacancies?: number;
  @IsString() @IsOptional() experienceLevel?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() attachments?: string[];
  @IsArray() @IsString({ each: true }) @IsOptional() links?: string[];

  // Preferences and Scheduling
  @IsString() @IsOptional() startDate?: string;
  @IsString() @IsOptional() visibility?: string;
  @IsString() @IsOptional() preferredLocation?: string;
  @IsString() @IsOptional() availability?: string;
  @IsString() @IsOptional() genderPreference?: string;
  @IsString() @IsOptional() countryPreference?: string;
}

export class UpdateProjectDto {
  @IsString() @IsOptional() title?: string;
  @IsString() @IsOptional() description?: string;
  @IsString() @IsOptional() category?: string;
  @IsString() @IsOptional() subCategory?: string;
  @IsEnum(ProjectStatus) @IsOptional() status?: ProjectStatus;
  @IsArray() @IsString({ each: true }) @IsOptional() skillsRequired?: string[];
  @IsNumber() @Min(0) @Max(10_000_000) @IsOptional() budgetMin?: number;
  @IsNumber() @Min(0) @Max(10_000_000) @IsOptional() budgetMax?: number;
  @IsEnum(ProjectType) @IsOptional() budgetType?: ProjectType;
  @IsNumber() @IsOptional() durationDays?: number;
  @IsNumber() @IsOptional() vacancies?: number;
  @IsString() @IsOptional() experienceLevel?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() attachments?: string[];
  @IsArray() @IsString({ each: true }) @IsOptional() links?: string[];

  // Preferences and Scheduling
  @IsString() @IsOptional() startDate?: string;
  @IsString() @IsOptional() visibility?: string;
  @IsString() @IsOptional() preferredLocation?: string;
  @IsString() @IsOptional() availability?: string;
  @IsString() @IsOptional() genderPreference?: string;
  @IsString() @IsOptional() countryPreference?: string;
}

export class ProjectQueryDto {
  @IsString() @IsOptional() category?: string;
  @IsString() @IsOptional() q?: string;
  @IsNumber() @IsOptional() minBudget?: number;
  @IsNumber() @IsOptional() maxBudget?: number;
  @IsString() @IsOptional() sort?: 'newest' | 'budget_high' | 'budget_low';
  @IsNumber() @IsOptional() page?: number;
  @IsNumber() @IsOptional() limit?: number;
}
