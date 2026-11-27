import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Availability, ExperienceLevel } from '@prisma/client';

export class UpdateHelperProfileDto {
  @IsInt()
  @IsOptional()
  userId?: number;

  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  degrees?: string[];

  @IsEnum(Availability)
  @IsOptional()
  availability?: Availability;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  district?: string;

  @IsString()
  @IsOptional()
  bio?: string;
}
