import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ReviewService } from './review.service';

type Doc = Record<string, any>;

const PRODUCT_ID = '507f1f77bcf86cd799439011';
const alice = { id: 'alice', email: 'a@x.test', role: 'user' };
const bob = { id: 'bob', email: 'b@x.test', role: 'user' };
const carol = { id: 'carol', email: 'c@x.test', role: 'user' };
const admin = { id: 'root', email: 'r@x.test', role: 'admin' };

// In-memory stand-ins for the two Mongoose models ReviewService uses.
function createFakes() {
  const products: Doc[] = [
    { _id: PRODUCT_ID, ratingsAverage: 0, ratingsQuantity: 0 },
  ];
  const reviews: Doc[] = [];
  let seq = 0;

  const productModel = {
    exists: async (filter: Doc) =>
      products.find((p) => String(p._id) === String(filter._id))
        ? { _id: filter._id }
        : null,
    updateOne: async (filter: Doc, update: Doc) => {
      Object.assign(
        products.find((p) => String(p._id) === String(filter._id))!,
        update,
      );
    },
  };

  const reviewModel = {
    create: async (data: Doc) => {
      const duplicate = reviews.some(
        (r) =>
          String(r.user) === String(data.user) &&
          String(r.product) === String(data.product),
      );
      if (duplicate) throw Object.assign(new Error('dup key'), { code: 11000 });
      const doc: Doc = { _id: `r${++seq}`, ...data, save: async () => {} };
      reviews.push(doc);
      return doc;
    },
    findById: async (id: string) => reviews.find((r) => r._id === id) ?? null,
    deleteOne: async (filter: Doc) => {
      const i = reviews.findIndex((r) => r._id === filter._id);
      if (i >= 0) reviews.splice(i, 1);
    },
    // Only the $match on product is needed to answer the $group in the service.
    aggregate: async (pipeline: Doc[]) => {
      const productId = String(pipeline[0].$match.product);
      const mine = reviews.filter((r) => String(r.product) === productId);
      return mine.length
        ? [
            {
              average:
                mine.reduce((sum, r) => sum + r.ratings, 0) / mine.length,
              count: mine.length,
            },
          ]
        : [];
    },
  };

  return { products, reviews, productModel, reviewModel };
}

describe('ReviewService', () => {
  let fakes: ReturnType<typeof createFakes>;
  let service: ReviewService;
  const product = () => fakes.products[0];

  beforeEach(() => {
    fakes = createFakes();
    service = new ReviewService(
      fakes.reviewModel as any,
      fakes.productModel as any,
    );
  });

  describe('create', () => {
    it('stores the review and updates the product rating', async () => {
      await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
        review: 'Great',
      });
      expect(product().ratingsAverage).toBe(5);
      expect(product().ratingsQuantity).toBe(1);

      await service.create(bob.id, { product: PRODUCT_ID, ratings: 4 });
      expect(product().ratingsAverage).toBe(4.5);
      expect(product().ratingsQuantity).toBe(2);
    });

    it('rounds the average to one decimal place', async () => {
      for (const [user, ratings] of [
        [alice, 5],
        [bob, 4],
        [carol, 4],
      ] as const) {
        await service.create(user.id, { product: PRODUCT_ID, ratings });
      }
      expect(product().ratingsAverage).toBe(4.3); // 13 / 3 = 4.33...
    });

    it('takes the reviewer from the token, not the body', async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 3,
      });
      expect(data.user).toBe('alice');
    });

    it('rejects a second review of the same product with 409', async () => {
      await service.create(alice.id, { product: PRODUCT_ID, ratings: 5 });
      await expect(
        service.create(alice.id, { product: PRODUCT_ID, ratings: 1 }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(product().ratingsQuantity).toBe(1);
    });

    it('rejects a review of a product that does not exist', async () => {
      await expect(
        service.create(alice.id, {
          product: '507f1f77bcf86cd7994390ff',
          ratings: 5,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it("lets the owner change a review and recalculates the product's rating", async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
      });
      await service.update(String(data._id), alice, {
        ratings: 2,
        review: 'Meh',
      });

      expect(fakes.reviews[0].ratings).toBe(2);
      expect(fakes.reviews[0].review).toBe('Meh');
      expect(product().ratingsAverage).toBe(2);
    });

    it("refuses to edit someone else's review, even for an admin", async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
      });
      await expect(
        service.update(String(data._id), bob, { ratings: 1 }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      await expect(
        service.update(String(data._id), admin, { ratings: 1 }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(fakes.reviews[0].ratings).toBe(5);
    });

    it('404s for an unknown review', async () => {
      await expect(
        service.update('nope', alice, { ratings: 1 }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('lets the owner delete and resets the rating when none are left', async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
      });
      await service.remove(String(data._id), alice);

      expect(fakes.reviews).toHaveLength(0);
      expect(product().ratingsAverage).toBe(0);
      expect(product().ratingsQuantity).toBe(0);
    });

    it('lets an admin moderate any review', async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 1,
      });
      await service.remove(String(data._id), admin);
      expect(fakes.reviews).toHaveLength(0);
    });

    it("refuses another customer's delete", async () => {
      const { data } = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
      });
      await expect(
        service.remove(String(data._id), bob),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(fakes.reviews).toHaveLength(1);
    });

    it('keeps the other reviews in the average', async () => {
      const first = await service.create(alice.id, {
        product: PRODUCT_ID,
        ratings: 5,
      });
      await service.create(bob.id, { product: PRODUCT_ID, ratings: 3 });
      await service.remove(String(first.data._id), alice);

      expect(product().ratingsAverage).toBe(3);
      expect(product().ratingsQuantity).toBe(1);
    });
  });
});
