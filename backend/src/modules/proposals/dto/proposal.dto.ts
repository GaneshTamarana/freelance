import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ProposedMilestoneDto {
  @IsString() title: string;
  @IsNumber() @Min(1) amount: number;
  @IsNumber() @Min(1) durationDays: number;
}

export class ProposalLinkDto {
  @IsString() title: string;
  @IsString() url: string;
}

export class CreateProposalDto {
  @IsString() projectId: string;
  @IsNumber() @Min(1) bidAmount: number;
  @IsNumber() @Min(1) estimatedDays: number;
  @IsString() @MaxLength(2000) coverLetter: string;
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProposedMilestoneDto)
  milestones?: ProposedMilestoneDto[];

  @IsArray() @IsOptional() @IsString({ each: true }) attachments?: string[];
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProposalLinkDto)
  links?: ProposalLinkDto[];
}

export class AcceptProposalDto {
  @IsString() proposalId: string;
}

export class UpdateProposalDto {
  @IsNumber() @IsOptional() @Min(1) bidAmount?: number;
  @IsNumber() @IsOptional() @Min(1) estimatedDays?: number;
  @IsString() @IsOptional() @MaxLength(2000) coverLetter?: string;
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProposedMilestoneDto)
  milestones?: ProposedMilestoneDto[];

  @IsArray() @IsOptional() @IsString({ each: true }) attachments?: string[];
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProposalLinkDto)
  links?: ProposalLinkDto[];
}
