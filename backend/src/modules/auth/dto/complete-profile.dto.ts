import {
  IsString,
  IsOptional,
  IsDateString,
  IsPhoneNumber,
  IsEnum,
} from 'class-validator';

export class CompleteProfileDto {
  @IsString()
  username: string;

  @IsString()
  @IsOptional()
  @IsPhoneNumber()
  phoneNumber?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsString()
  @IsOptional()
  @IsDateString()
  dob?: string;
}
