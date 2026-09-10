import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  IsEnum,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsBoolean,
  ValidateNested,
  IsDateString,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FreelanceOrderStatus } from '../../../database/schemas/freelance-order.schema.js';
import { IsAfterNow } from '../../../shared/validators/is-after-now.validator.js';

export class RequestOrderDto {
  @IsString() gigId: string;
  @IsEnum(['basic', 'standard', 'premium']) packageType:
    | 'basic'
    | 'standard'
    | 'premium';
  @IsString() @MaxLength(5000) requirements: string;
  @IsString() projectTitle: string;
  @IsDateString()
  @IsAfterNow({ message: 'Deadline must be a future date' })
  clientDeadline: string; // ISO 8601 date string — must be strictly in the future
}

export class ClaimFundsDto {
  @IsString() @IsNotEmpty() orderId: string;
}

class ProposalMilestoneDto {
  @IsString() @MaxLength(200) title: string;
  @IsNumber() @Min(1) @Max(10_000_000) amount: number;
  @IsNumber() @Min(1) @Max(365) durationDays: number;
}

export class CreateFromProposalDto {
  @IsString() clientId: string;
  @IsString() freelancerId: string;
  @IsString() projectId: string;
  @IsString() proposalId: string;
  @IsString() @MaxLength(300) projectTitle: string;
  @IsNumber() @Min(1) @Max(10_000_000) totalAmount: number;
  @IsNumber() @Min(1) @Max(365) deadlineDays: number;
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProposalMilestoneDto)
  milestones: ProposalMilestoneDto[];
  @IsString() @IsOptional() razorpayOrderId?: string;
  @IsString() @IsOptional() razorpayPaymentId?: string;
  @IsString() @IsOptional() contractId?: string;
}

export class CreateFromGigDto {
  @IsString()
  @IsNotEmpty({ message: 'Gig ID is required' })
  gigId: string;

  @IsString()
  @IsOptional()
  @IsEnum(['basic', 'standard', 'premium'], {
    message: 'Package must be basic, standard, or premium',
  })
  selectedPackage?: 'basic' | 'standard' | 'premium';

  @IsString()
  @IsOptional()
  @MaxLength(5000, { message: 'Requirements must be under 5000 characters' })
  requirements?: string;

  @IsString() @IsOptional() razorpayOrderId?: string;
  @IsString() @IsOptional() razorpayPaymentId?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200, { message: 'Order title must be under 200 characters' })
  orderTitle?: string;
}

export class AttachmentDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsNotEmpty() url!: string;
  @IsString() @IsNotEmpty() size!: string;
  @IsString() @IsNotEmpty() type!: string;
}

export class SendMessageDto {
  @IsString() @IsOptional() orderId?: string;
  @IsString() @IsOptional() @MaxLength(5000) text?: string;
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];
  @IsString() @IsOptional() milestoneId?: string;
}

export class SubmitDeliveryDto {
  @IsString() @MaxLength(1000) note: string;
  @IsString() @IsOptional() deliveryUrl?: string;
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];
}

export class UpdateMilestoneDto {
  @IsString() milestoneId: string;
  @IsEnum(['pending', 'in-progress', 'delivered', 'revision', 'completed'])
  status: string;
}

export class RequestRevisionDto {
  @IsString() @IsNotEmpty() @MinLength(10) @MaxLength(1000) reason: string;
}

export class SubmitRequirementsDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(3000)
  requirementsText: string;
}

export class ProposeSessionSlotsDto {
  @IsArray() @IsDateString({}, { each: true }) proposedTimes: string[];
  @IsNumber() @Min(15) @Max(480) durationMinutes: number;
}

export class ConfirmSessionSlotDto {
  @IsDateString() selectedTime: string;
}
