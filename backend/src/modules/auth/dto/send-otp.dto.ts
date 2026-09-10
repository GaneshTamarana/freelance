import { IsString, IsNotEmpty, IsPhoneNumber } from 'class-validator';

export class SendOtpDto {
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  phoneNumber: string;
}
