import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, productSchema } from './product.schema';
import { Brand, brandSchema } from '../brand/brand.schema';
import { Review, reviewSchema } from '../review/review.schema';
import { Category, categorySchema } from '../category/category.schema';
import {
  SubCategory,
  subCategorySchema,
} from '../sub-category/sub-category.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: productSchema },
      { name: Category.name, schema: categorySchema },
      { name: SubCategory.name, schema: subCategorySchema },
      { name: Brand.name, schema: brandSchema },
      { name: Review.name, schema: reviewSchema },
    ]),
  ],
  controllers: [ProductController],
  providers: [ProductService],
})
export class ProductModule {}
