import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  MaxLength,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GigStatus } from '../../../database/schemas/gig.schema.js';

export class GigPackageDto {
  @IsString() name: string;
  @IsString() @IsOptional() description: string;
  @IsNumber() @Min(0) price: number;
  @IsNumber() @Min(1) deliveryDays: number;
  @IsString() revisions: string;
  @IsArray() @IsString({ each: true }) @IsOptional() features?: string[];
}

export class GigFaqDto {
  @IsString() question: string;
  @IsString() answer: string;
}

export class CreateGigDto {
  @IsString() @MaxLength(150) title: string;
  @IsString() description: string;
  @IsString() category: string;
  @IsString() @IsOptional() subCategory?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() tags?: string[];
  @IsArray() @IsString({ each: true }) @IsOptional() images?: string[];
  @IsString() @IsOptional() videoUrl?: string;
  @IsString() @IsOptional() coverMediaType?: string;

  @IsObject()
  @ValidateNested()
  @Type(() => GigPackageDto)
  basicPackage: GigPackageDto;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => GigPackageDto)
  standardPackage?: GigPackageDto;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => GigPackageDto)
  premiumPackage?: GigPackageDto;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GigFaqDto)
  faqs?: GigFaqDto[];

  @IsString() @IsOptional() requirements?: string;

  /** Allow frontend to set initial status (e.g. 'active' on publish or 'draft' on save) */
  @IsEnum(GigStatus) @IsOptional() status?: GigStatus;
}

export class UpdateGigDto {
  @IsString() @MaxLength(150) @IsOptional() title?: string;
  @IsString() @IsOptional() description?: string;
  @IsString() @IsOptional() category?: string;
  @IsString() @IsOptional() subCategory?: string;
  @IsArray() @IsString({ each: true }) @IsOptional() tags?: string[];
  @IsArray() @IsString({ each: true }) @IsOptional() images?: string[];
  @IsString() @IsOptional() videoUrl?: string;
  @IsString() @IsOptional() coverMediaType?: string;
  @IsEnum(GigStatus) @IsOptional() status?: GigStatus;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => GigPackageDto)
  basicPackage?: GigPackageDto;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => GigPackageDto)
  standardPackage?: GigPackageDto;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => GigPackageDto)
  premiumPackage?: GigPackageDto;

  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GigFaqDto)
  faqs?: GigFaqDto[];

  @IsString() @IsOptional() requirements?: string;
}

export class GigQueryDto {
  @IsString() @IsOptional() category?: string;
  @IsString() @IsOptional() subCategory?: string;
  @IsString() @IsOptional() q?: string;
  @IsNumber() @IsOptional() minPrice?: number;
  @IsNumber() @IsOptional() maxPrice?: number;
  @IsString() @IsOptional() sort?: 'newest' | 'rating' | 'orders';
  @IsNumber() @IsOptional() page?: number;
  @IsNumber() @IsOptional() limit?: number;
}
