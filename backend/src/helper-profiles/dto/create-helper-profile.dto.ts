import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ExperienceLevel, Availability } from '@prisma/client';

export class CreateHelperProfileDto {
  @IsInt()
  @IsOptional()
  userId?: number;

  @IsEnum(ExperienceLevel)
  experienceLevel: ExperienceLevel;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  degrees?: string[];

  @IsEnum(Availability)
  availability: Availability;

  @IsString()
  @MaxLength(100)
  district: string;

  @IsString()
  @IsOptional()
  bio?: string;
}
