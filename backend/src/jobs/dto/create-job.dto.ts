import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Availability, Urgency } from '@prisma/client';

export class CreateJobDto {
  @IsInt()
  @IsOptional()
  clientId?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(Availability)
  timeType: Availability;

  @IsEnum(Urgency)
  @IsOptional()
  urgency?: Urgency;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  district: string;
}
