import { IsString, IsOptional, IsEnum, IsIn, IsNotEmpty, MaxLength, IsNumber, Min, Max, IsInt } from 'class-validator';
import { ContractStatus } from '../../../database/schemas/contract.schema.js';

export class ContractQueryDto {
  @IsOptional()
  @IsIn(['client', 'freelancer'])
  role?: 'client' | 'freelancer';

  @IsOptional()
  @IsEnum(ContractStatus)
  status?: ContractStatus;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;
}

export class ProposeAmendmentDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(1000)
  description: string;

  @IsOptional()
  @IsNumber()
  @Min(-1000000)
  @Max(10000000)
  priceDelta?: number;

  @IsOptional()
  @IsInt()
  @Min(-365)
  @Max(365)
  deadlineDaysDelta?: number;
}
