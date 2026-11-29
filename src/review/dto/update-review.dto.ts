import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateReviewDto } from './create-review.dto';

// The product a review belongs to can't be changed.
export class UpdateReviewDto extends OmitType(PartialType(CreateReviewDto), [
  'product',
] as const) {}
