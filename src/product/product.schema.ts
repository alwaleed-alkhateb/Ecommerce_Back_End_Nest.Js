import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Brand } from '../brand/brand.schema';
import { Category } from '../category/category.schema';
import { SubCategory } from '../sub-category/sub-category.schema';

export type productDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {
  @Prop({
    type: String,
    required: true,
    min: [3, 'Title must be at least 3 characters'],
  })
  title: string;
  @Prop({
    type: String,
    required: true,
    min: [20, 'Description must be at least 20 characters'],
  })
  description: string;
  @Prop({
    type: Number,
    required: true,
    default: 1,
    min: [1, 'Description must be at least 1 product'],
  })
  quantity: number;
  @Prop({
    type: String,
    required: true,
  })
  imageCover: string;
  @Prop({
    type: Array,
    required: false,
  })
  images: string[];
  @Prop({
    type: Number,
    required: false,
    default: 0,
  })
  sold: number;
  @Prop({
    type: Number,
    required: true,
    min: [1, 'Price must be at least 1 SR'],
    max: [20000, 'Price must be at most 20000 SR'],
  })
  price: number;
  @Prop({
    type: Number,
    required: false,
    default: 0,
    max: [20000, 'Price must be at most 20000 SR'],
  })
  priceAfterDiscount: number;
  @Prop({
    type: Array,
    required: false,
  })
  colors: string[];
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: Category.name,
  })
  category: string;
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: false,
    ref: SubCategory.name,
  })
  subCategory: string;
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: false,
    ref: Brand.name,
  })
  brand: string;
  @Prop({
    type: Number,
    required: false,
    default: 0,
  })
  ratingsAverage: number;
  @Prop({
    type: Number,
    required: false,
    default: 0,
  })
  ratingsQuantity: number;
}

export const productSchema = SchemaFactory.createForClass(Product);

// Indexes for the product list (GET /v1/product).
// Rule: equality filters first, then the sort fields ({ title, _id } in findAll).
productSchema.index({ title: 1, _id: 1 }); // default list, sorted by title
productSchema.index({ category: 1, title: 1, _id: 1 }); // ?category=...
productSchema.index({ subCategory: 1, title: 1, _id: 1 }); // ?subCategory=...
productSchema.index({ brand: 1, title: 1, _id: 1 }); // ?brand=...
// Keyword search. A collection can have only one text index.
productSchema.index(
  { title: 'text', description: 'text' },
  { weights: { title: 3, description: 1 }, name: 'product_text_search' },
);
