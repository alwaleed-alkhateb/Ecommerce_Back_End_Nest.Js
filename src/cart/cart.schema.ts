import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';
import { Product } from '../product/product.schema';
import { User } from '../user/user.schema';
import { Coupon } from '../coupon/coupon.schema';

export type cartDocument = HydratedDocument<Cart>;

@Schema({ _id: true })
export class CartItem {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: Product.name,
  })
  productId: string;

  @Prop({ type: Number, required: true, default: 1, min: 1 })
  quantity: number;

  @Prop({ type: String, required: false, default: '' })
  color: string;
}
export const cartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({ _id: false })
export class CartCoupon {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: Coupon.name,
  })
  couponId: string;
}
export const cartCouponSchema = SchemaFactory.createForClass(CartCoupon);

@Schema({ timestamps: true })
export class Cart {
  @Prop({ type: [cartItemSchema], default: [] })
  cartItems: CartItem[];

  @Prop({ type: Number, default: 0 })
  totalPrice: number;

  @Prop({ type: Number, default: 0 })
  totalPriceAfterDiscount: number;

  @Prop({ type: [cartCouponSchema], default: [] })
  coupons: CartCoupon[];

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    ref: User.name,
  })
  user: string;
}

export const cartSchema = SchemaFactory.createForClass(Cart);
