import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { ApplicationStatus } from '@prisma/client';

export class CreateApplicationDto {
  @IsInt()
  jobId: number;

  @IsInt()
  @IsOptional()
  helperId?: number;

  @IsEnum(ApplicationStatus)
  @IsOptional()
  status?: ApplicationStatus;
}
