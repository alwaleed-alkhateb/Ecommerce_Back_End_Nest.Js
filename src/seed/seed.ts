// Seeds the Electronics, Clothes, Home & Kitchen and Sports categories, a few brands and 10 products.
//   npm run seed
// Safe to run more than once: anything that already exists (matched by name or
// title) is left untouched.
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { Brand } from '../brand/brand.schema';
import { Category } from '../category/category.schema';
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

    const category = await categoryModel.findOneAndUpdate(
      { name: SEED_CATEGORY.name },
      { $setOnInsert: { image: SEED_CATEGORY.image } },
      { upsert: true, new: true },
    );

    for (const { name, image } of SEED_EXTRA_CATEGORIES) {
      await categoryModel.updateOne(
        { name },
        { $setOnInsert: { image } },
        { upsert: true },
      );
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
    for (const { title, brand, ...fields } of SEED_PRODUCTS) {
      const result = await productModel.updateOne(
        { title },
        {
          $setOnInsert: {
            ...fields,
            sold: 0,
            category: category._id,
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
