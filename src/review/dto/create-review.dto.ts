import {
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReviewDto {
  @IsString({ message: 'product must be a string' })
  @IsMongoId({ message: 'product must be a valid mongo id' })
  product: string;

  @IsInt({ message: 'ratings must be a whole number' })
  @Min(1, { message: 'ratings must be at least 1' })
  @Max(5, { message: 'ratings must be at most 5' })
  ratings: number;

  @IsOptional()
  @IsString({ message: 'review must be a string' })
  @MaxLength(500, { message: 'review must be at most 500 characters' })
  review?: string;
}
