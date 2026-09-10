import { IsNotEmpty, IsString } from 'class-validator';

export class LeaveWorkroomDto {
  @IsString()
  @IsNotEmpty()
  workroomId: string;
}
