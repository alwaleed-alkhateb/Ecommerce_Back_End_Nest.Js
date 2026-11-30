// Seeds the categories, a few brands and 25 products (at least 5 per category). Ratings are never
// invented: they always come from real reviews (seeded products start at 0).
//   npm run seed
// Safe to run more than once: anything that already exists (matched by name or
// title) is left untouched.
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { Brand } from '../brand/brand.schema';
import { Category } from '../category/category.schema';
import { Review } from '../review/review.schema';
import { Product } from '../product/product.schema';
import {
  SEED_BRANDS,
  SEED_CATEGORY,
  SEED_EXTRA_CATEGORIES,
  SEED_PRODUCTS,
} from './products.data';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const categoryModel = app.get<Model<Category>>(
      getModelToken(Category.name),
      { strict: false },
    );
    const brandModel = app.get<Model<Brand>>(getModelToken(Brand.name), {
      strict: false,
    });
    const productModel = app.get<Model<Product>>(getModelToken(Product.name), {
      strict: false,
    });

    const reviewModel = app.get<Model<Review>>(getModelToken(Review.name), {
      strict: false,
    });

    const category = await categoryModel.findOneAndUpdate(
      { name: SEED_CATEGORY.name },
      { $setOnInsert: { image: SEED_CATEGORY.image } },
      { upsert: true, new: true },
    );

    const categoryIds = new Map<string, unknown>([
      [SEED_CATEGORY.name, category._id],
    ]);
    for (const { name, image } of SEED_EXTRA_CATEGORIES) {
      const extra = await categoryModel.findOneAndUpdate(
        { name },
        { $setOnInsert: { image } },
        { upsert: true, new: true },
      );
      categoryIds.set(name, extra._id);
      console.log(`  category: ${name}`);
    }

    const brandIds = new Map<string, unknown>();
    for (const { name, image } of SEED_BRANDS) {
      const brand = await brandModel.findOneAndUpdate(
        { name },
        { $setOnInsert: { image } },
        { upsert: true, new: true },
      );
      brandIds.set(name, brand._id);
    }

    let created = 0;
    for (const {
      title,
      brand,
      category: categoryName,
      ...fields
    } of SEED_PRODUCTS) {
      const result = await productModel.updateOne(
        { title },
        {
          $setOnInsert: {
            ...fields,
            sold: 0,
            category: categoryIds.get(categoryName ?? SEED_CATEGORY.name),
            brand: brandIds.get(brand),
          },
        },
        { upsert: true },
      );
      if (result.upsertedCount > 0) {
        created++;
        console.log(`  + ${title}`);
      } else {
        console.log(`  = ${title} (already exists)`);
      }
    }

    // Earlier versions seeded made-up ratings; recompute from real reviews so
    // products without reviews show none.
    for (const { title } of SEED_PRODUCTS) {
      const found = await productModel.findOne({ title });
      if (!found) continue;
      const [stats] = await reviewModel.aggregate<{ avg: number; n: number }>([
        { $match: { product: found._id } },
        { $group: { _id: null, avg: { $avg: '$ratings' }, n: { $sum: 1 } } },
      ]);
      await productModel.updateOne(
        { _id: found._id },
        {
          ratingsAverage: stats ? Math.round(stats.avg * 10) / 10 : 0,
          ratingsQuantity: stats ? stats.n : 0,
        },
      );
    }

    console.log(
      `Done: ${created} product(s) added, ${SEED_PRODUCTS.length - created} already existed.`,
    );
  } finally {
    await app.close();
  }
}

seed().catch((error: unknown) => {
  console.error(
    'Seeding failed:',
    error instanceof Error ? error.message : error,
  );
  console.error('Check that .env defines URI and that MongoDB is reachable.');
  process.exitCode = 1;
});
