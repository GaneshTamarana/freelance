import { IsNotEmpty, IsString } from 'class-validator';

export class JoinWorkroomDto {
  @IsString()
  @IsNotEmpty()
  workroomId: string;
}
