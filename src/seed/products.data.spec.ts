import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto } from '../product/dto/create-product.dto';
import { SEED_BRANDS, SEED_PRODUCTS } from './products.data';

const SOME_OBJECT_ID = '507f1f77bcf86cd799439011';

describe('seed products', () => {
  it('has 10 products with unique titles', () => {
    expect(SEED_PRODUCTS).toHaveLength(10);
    expect(new Set(SEED_PRODUCTS.map((p) => p.title)).size).toBe(10);
  });

  it('only references brands that are seeded', () => {
    const brands = SEED_BRANDS.map((b) => b.name);
    for (const product of SEED_PRODUCTS) {
      expect(brands).toContain(product.brand);
    }
  });

  it('never prices the discount above the price', () => {
    for (const { price, priceAfterDiscount } of SEED_PRODUCTS) {
      if (priceAfterDiscount !== undefined) {
        expect(priceAfterDiscount).toBeLessThanOrEqual(price);
      }
    }
  });

  // The same rules POST /v1/product enforces, so the data is something the API itself would accept.
  it.each(SEED_PRODUCTS.map((p) => [p.title, p] as const))(
    '%s passes the API product validation',
    async (_title, product) => {
      const dto = plainToInstance(CreateProductDto, {
        title: product.title,
        description: product.description,
        quantity: product.quantity,
        imageCover: product.imageCover,
        images: product.images,
        price: product.price,
        priceAfterDiscount: product.priceAfterDiscount,
        colors: product.colors,
        category: SOME_OBJECT_ID,
        brand: SOME_OBJECT_ID,
      });
      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      expect(errors).toEqual([]);
    },
  );
});
