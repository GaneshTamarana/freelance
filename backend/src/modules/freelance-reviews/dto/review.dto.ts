import { IsString, IsNumber, Min, Max, MaxLength, IsIn } from 'class-validator';

export class CreateReviewDto {
  @IsString()
  orderId: string;

  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @MaxLength(1000)
  comment: string;

  @IsString()
  @IsIn(['client_to_freelancer', 'freelancer_to_client'])
  reviewType: 'client_to_freelancer' | 'freelancer_to_client';
}
