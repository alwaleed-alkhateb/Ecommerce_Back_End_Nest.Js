import { PageQuery, paginate } from '../common/pagination';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Coupon } from './coupon.schema';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';

// MongoDB error code for a unique index violation.
const DUPLICATE_KEY = 11000;
const isDuplicateKey = (error: unknown) =>
  (error as { code?: number }).code === DUPLICATE_KEY;

@Injectable()
export class CouponService {
  constructor(@InjectModel(Coupon.name) private couponModule: Model<Coupon>) {}

  async create(createCouponDto: CreateCouponDto) {
    // No findOne check first: two admins creating the same code at the same
    // moment could both pass it. The unique index rejects the second insert.
    try {
      const newCoupon = await this.couponModule.create(createCouponDto);
      return {
        status: 200,
        message: 'Coupon created successfully',
        data: newCoupon,
      };
    } catch (error) {
      if (isDuplicateKey(error)) {
        throw new ConflictException('Coupon already exist');
      }
      throw error;
    }
  }

  async findAll(query: PageQuery = {}) {
    const { page, limit, skip } = paginate(query);
    const [coupons, total] = await Promise.all([
      this.couponModule
        .find()
        .sort({ _id: 1 }) // a fixed order, so pages don't overlap
        .skip(skip)
        .limit(limit)
        .select('-__v'),
      this.couponModule.countDocuments(),
    ]);
    return {
      status: 200,
      message: 'Coupons found',
      length: coupons.length,
      total,
      page,
      isEmpty: coupons.length > 0 ? 'false' : 'true',
      data: coupons,
    };
  }

  async findOne(id: string) {
    const coupon = await this.couponModule.findById(id).select('-__v');
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    return {
      status: 200,
      message: 'Coupon found',
      data: coupon,
    };
  }

  async update(id: string, updateCouponDto: UpdateCouponDto) {
    const coupon = await this.couponModule.findById(id).select('-__v');
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    try {
      const updatedCoupon = await this.couponModule.findByIdAndUpdate(
        id,
        updateCouponDto,
        { new: true },
      );
      return {
        status: 200,
        message: 'Coupon updated successfully',
        data: updatedCoupon,
      };
    } catch (error) {
      // Renaming a coupon to a code another coupon already uses.
      if (isDuplicateKey(error)) {
        throw new ConflictException('Coupon already exist');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const coupon = await this.couponModule.findById(id).select('-__v');
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }
    await this.couponModule.findByIdAndDelete(id);
  }
}
