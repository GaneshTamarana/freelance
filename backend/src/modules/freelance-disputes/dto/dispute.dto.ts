import {
  IsString,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DisputeReason,
  DisputeStatus,
} from '../../../database/schemas/freelance-dispute.schema.js';

export class RaiseDisputeDto {
  @IsMongoId()
  orderId: string;

  @IsEnum(DisputeReason)
  reason: DisputeReason;

  @IsString()
  @MaxLength(2000)
  description: string;
}

export class AddDisputeMessageDto {
  @IsString()
  @MaxLength(2000)
  text: string;
}

export class ResolveDisputeDto {
  @IsEnum(DisputeStatus)
  resolution: DisputeStatus;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  comment: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  refundPercent?: number;
}
