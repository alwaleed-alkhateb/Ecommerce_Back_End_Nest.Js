import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartService } from './cart.service';
import { CartAdminController, CartController } from './cart.controller';
import { Cart, cartSchema } from './cart.schema';
import { Product, productSchema } from '../product/product.schema';
import { Coupon, couponSchema } from '../coupon/coupon.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cart.name, schema: cartSchema },
      { name: Product.name, schema: productSchema },
      { name: Coupon.name, schema: couponSchema },
    ]),
  ],
  controllers: [CartController, CartAdminController],
  providers: [CartService],
})
export class CartModule {}
