import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { ConversationType, ModuleScope } from '../schemas/conversation.schema.js';

export class CreateConversationDto {
  @IsEnum(ConversationType)
  type: ConversationType;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  @IsNotEmpty()
  participantIds: string[];

  @IsOptional()
  @IsString()
  communityId?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsBoolean()
  isMeetingGroup?: boolean;

  /**
   * Which product module this conversation belongs to.
   * If omitted, the service auto-assigns based on ConversationType.
   */
  @IsOptional()
  @IsEnum(ModuleScope)
  moduleScope?: ModuleScope;

  @IsOptional()
  @IsString()
  clientUserId?: string;

  @IsOptional()
  @IsString()
  sellerUserId?: string;

  @IsOptional()
  @IsString()
  role?: 'client' | 'seller';

  @IsOptional()
  settings?: any;
}
