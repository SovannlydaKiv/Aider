import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateReviewDto {
  @IsInt()
  @IsOptional()
  clientId?: number;

  @IsInt()
  helperId: number;

  @IsInt()
  jobId: number;

  @IsInt()
  @Min(1)
  @Max(5)
  ratingScore: number;

  @IsString()
  @IsOptional()
  comment?: string;
}
