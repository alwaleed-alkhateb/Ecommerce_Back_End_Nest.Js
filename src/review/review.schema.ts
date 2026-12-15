import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Product } from '../product/product.schema';
import { User } from '../user/user.schema';

export type reviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: true })
export class Review {
  @Prop({
    type: String,
    required: false,
    trim: true,
    maxlength: [500, 'Review must be at most 500 characters'],
  })
  review: string;

  @Prop({
    type: Number,
    required: true,
    min: [1, 'Ratings must be at least 1'],
    max: [5, 'Ratings must be at most 5'],
  })
  ratings: number;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: User.name,
  })
  user: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: Product.name,
  })
  product: string;
}

export const reviewSchema = SchemaFactory.createForClass(Review);

// One review per customer per product.
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

// GET /v1/review?product=... filters by product and sorts by newest first.
// The index above starts with user, so it can't serve that query.
reviewSchema.index({ product: 1, createdAt: -1 });
