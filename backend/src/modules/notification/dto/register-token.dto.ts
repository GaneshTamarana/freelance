import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';

export class RegisterTokenDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsEnum(['web', 'android', 'ios'])
  @IsOptional()
  device?: string = 'web';

  @IsString()
  @IsOptional()
  browser?: string = 'unknown';
}
