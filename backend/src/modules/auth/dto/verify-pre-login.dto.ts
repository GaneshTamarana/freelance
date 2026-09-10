import { IsString, IsNotEmpty } from 'class-validator';

export class VerifyPreLoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  phoneNumber: string;

  @IsString()
  @IsNotEmpty({ message: 'OTP is required' })
  otp: string;
}
