import {
  IsArray,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Availability, ExperienceLevel } from '@prisma/client';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password: string;

  /** Public registration only allows client or helper (never self-escalating to admin) */
  @IsIn(['client', 'helper'])
  role: 'client' | 'helper';

  @IsString()
  @IsOptional()
  @MaxLength(100)
  district?: string;

  @IsEnum(ExperienceLevel)
  @IsOptional()
  experienceLevel?: ExperienceLevel;

  @IsEnum(Availability)
  @IsOptional()
  availability?: Availability;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  degrees?: string[];

  @IsString()
  @IsOptional()
  @MaxLength(500)
  bio?: string;
}
