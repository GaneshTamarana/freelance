import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export class CreateFreelanceCheckoutDto {
  @IsString()
  @IsNotEmpty()
  gigId: string;

  @IsEnum(['basic', 'standard', 'premium'])
  packageKey: 'basic' | 'standard' | 'premium';

  @IsString()
  @IsNotEmpty()
  requirements: string;

  @IsString()
  @IsOptional()
  orderTitle?: string;
}

export class CreateProposalCheckoutDto {
  @IsString()
  @IsNotEmpty()
  proposalId: string;
}

export class VerifyFreelancePaymentDto {
  @IsString()
  @IsNotEmpty()
  razorpay_order_id: string;

  @IsString()
  @IsNotEmpty()
  razorpay_payment_id: string;

  @IsString()
  @IsNotEmpty()
  razorpay_signature: string;

  @IsString()
  @IsNotEmpty()
  orderId: string; // The human-readable or MongoDB ID of the freelance order (if created) or context
}
