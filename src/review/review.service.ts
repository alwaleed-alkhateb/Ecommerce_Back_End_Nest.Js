import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { Model, Types } from 'mongoose';
import type { JwtUser } from '../guard/auth-request';
import { Product } from '../product/product.schema';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Review, reviewDocument } from './review.schema';

@Injectable()
export class ReviewService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<Review>,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
  ) {}

  // Keeps the product's ratingsAverage / ratingsQuantity in step with its reviews.
  private async refreshProductRatings(productId: string) {
    const [stats] = await this.reviewModel.aggregate<{
      average: number;
      count: number;
    }>([
      { $match: { product: new Types.ObjectId(productId) } },
      {
        $group: {
          _id: '$product',
          average: { $avg: '$ratings' },
          count: { $sum: 1 },
        },
      },
    ]);

    await this.productModel.updateOne(
      { _id: productId },
      {
        ratingsAverage: stats ? Math.round(stats.average * 10) / 10 : 0,
        ratingsQuantity: stats?.count ?? 0,
      },
    );
  }

  async create(userId: string, createReviewDto: CreateReviewDto) {
    const product = await this.productModel.exists({
      _id: createReviewDto.product,
    });
    if (!product) {
      throw new NotFoundException('Product Not Found');
    }

    let review: reviewDocument;
    try {
      review = await this.reviewModel.create({
        ...createReviewDto,
        user: userId,
      });
    } catch (error) {
      // The unique (user, product) index: one review per customer per product.
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('You have already reviewed this product');
      }
      throw error;
    }

    await this.refreshProductRatings(createReviewDto.product);
    return {
      status: 200,
      message: 'Review created successfully',
      data: review,
    };
  }

  async findAll(query: { product?: string; page?: string; limit?: string }) {
    if (query.product && !isMongoId(query.product)) {
      throw new HttpException('Invalid product', 400);
    }
    const filter = query.product ? { product: query.product } : {};
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));

    const reviews = await this.reviewModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-__v')
      .populate('user', 'name'); // only the reviewer's name is public

    return {
      status: 200,
      message: 'Reviews found',
      length: reviews.length,
      data: reviews,
    };
  }

  async findOne(id: string) {
    const review = await this.reviewModel
      .findById(id)
      .select('-__v')
      .populate('user', 'name');
    if (!review) {
      throw new NotFoundException('Review Not Found');
    }
    return { status: 200, message: 'Review found', data: review };
  }

  async update(id: string, user: JwtUser, updateReviewDto: UpdateReviewDto) {
    const review = await this.reviewModel.findById(id);
    if (!review) {
      throw new NotFoundException('Review Not Found');
    }
    if (String(review.user) !== user.id) {
      throw new ForbiddenException('You can only edit your own review');
    }

    if (updateReviewDto.ratings !== undefined) {
      review.ratings = updateReviewDto.ratings;
    }
    if (updateReviewDto.review !== undefined) {
      review.review = updateReviewDto.review;
    }
    await review.save();

    await this.refreshProductRatings(String(review.product));
    return {
      status: 200,
      message: 'Review updated successfully',
      data: review,
    };
  }

  async remove(id: string, user: JwtUser) {
    const review = await this.reviewModel.findById(id);
    if (!review) {
      throw new NotFoundException('Review Not Found');
    }
    // Owners can delete their own review; admins can moderate any.
    if (String(review.user) !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('You can only delete your own review');
    }

    await this.reviewModel.deleteOne({ _id: review._id });
    await this.refreshProductRatings(String(review.product));
    return { status: 200, message: 'Review deleted successfully' };
  }
}
