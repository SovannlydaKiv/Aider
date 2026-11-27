import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Availability, JobStatus, Urgency } from '@prisma/client';

export class UpdateJobDto {
  @IsInt()
  @IsOptional()
  clientId?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  description?: string;

  @IsEnum(Availability)
  @IsOptional()
  timeType?: Availability;

  @IsEnum(Urgency)
  @IsOptional()
  urgency?: Urgency;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @IsOptional()
  district?: string;

  @IsEnum(JobStatus)
  @IsOptional()
  status?: JobStatus;
}
