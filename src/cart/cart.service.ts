import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cart, cartDocument } from './cart.schema';
import { Product } from '../product/product.schema';
import { Coupon } from '../coupon/coupon.schema';
import { ApplyCouponDto, CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@Injectable()
export class CartService {
  constructor(
    @InjectModel(Cart.name) private readonly cartModel: Model<Cart>,
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    @InjectModel(Coupon.name) private readonly couponModel: Model<Coupon>,
  ) {}

  // Recalculate totalPrice and totalPriceAfterDiscount from current product prices
  private async calcTotals(cart: cartDocument) {
    // One query for every product in the cart, instead of one findById per
    // item (the N+1 problem: 20 items used to mean 20 extra queries).
    const ids = cart.cartItems.map((item) => item.productId);
    const products = await this.productModel
      .find({ _id: { $in: ids } })
      .select('price priceAfterDiscount');
    const productsById = new Map(products.map((p) => [p.id, p]));

    let total = 0;
    for (const item of cart.cartItems) {
      const product = productsById.get(item.productId.toString());
      if (!product) continue;
      const unitPrice =
        product.priceAfterDiscount > 0
          ? product.priceAfterDiscount
          : product.price;
      total += unitPrice * item.quantity;
    }
    cart.totalPrice = total;

    // Coupon discount is a percentage; drop the coupon if it has expired
    let discount = 0;
    if (cart.coupons.length > 0) {
      const coupon = await this.couponModel.findById(cart.coupons[0].couponId);
      if (coupon && new Date(coupon.expireDate) > new Date()) {
        discount = coupon.discount;
      } else {
        cart.coupons = [];
      }
    }
    cart.totalPriceAfterDiscount =
      discount > 0 ? +(total - (total * discount) / 100).toFixed(2) : total;
  }

  private populated(cart: cartDocument) {
    return cart.populate(
      'cartItems.productId',
      'title price priceAfterDiscount imageCover quantity',
    );
  }

  private async getUserCart(userId: string) {
    const cart = await this.cartModel.findOne({ user: userId });
    if (!cart) {
      throw new NotFoundException('Cart Not Found');
    }
    return cart;
  }

  async addToCart(
    userId: string,
    productId: string,
    createCartDto: CreateCartDto,
  ) {
    const quantity = createCartDto?.quantity || 1;
    const color = createCartDto?.color || '';

    const product = await this.productModel.findById(productId);
    if (!product) {
      throw new NotFoundException('Product Not Found');
    }

    let cart = await this.cartModel.findOne({ user: userId });
    if (!cart) {
      cart = new this.cartModel({ user: userId, cartItems: [] });
    }

    const existing = cart.cartItems.find(
      (item) => item.productId.toString() === productId && item.color === color,
    );
    const newQuantity = (existing?.quantity || 0) + quantity;
    if (newQuantity > product.quantity) {
      throw new HttpException('Not enough quantity in stock', 400);
    }

    if (existing) {
      existing.quantity = newQuantity;
    } else {
      cart.cartItems.push({ productId, quantity, color });
    }

    await this.calcTotals(cart);
    await cart.save();
    return {
      status: 200,
      message: 'Product added to cart',
      data: await this.populated(cart),
    };
  }

  async findMyCart(userId: string) {
    const cart = await this.getUserCart(userId);
    await this.calcTotals(cart);
    // A read should only write when a price or coupon really changed.
    // (save() on an unchanged document still costs one extra query.)
    if (cart.isModified()) await cart.save();
    return {
      status: 200,
      message: 'Found Cart',
      numOfItems: cart.cartItems.length,
      data: await this.populated(cart),
    };
  }

  async updateItem(
    userId: string,
    productId: string,
    updateCartDto: UpdateCartDto,
  ) {
    const cart = await this.getUserCart(userId);
    const color = updateCartDto?.color || '';
    const item = cart.cartItems.find(
      (i) => i.productId.toString() === productId && i.color === color,
    );
    if (!item) {
      throw new NotFoundException('Product Not Found in Cart');
    }

    const product = await this.productModel.findById(productId);
    if (!product) {
      throw new NotFoundException('Product Not Found');
    }
    if (updateCartDto.quantity > product.quantity) {
      throw new HttpException('Not enough quantity in stock', 400);
    }

    item.quantity = updateCartDto.quantity;
    await this.calcTotals(cart);
    await cart.save();
    return {
      status: 200,
      message: 'Cart Updated successfully',
      data: await this.populated(cart),
    };
  }

  async removeItem(userId: string, productId: string) {
    const cart = await this.getUserCart(userId);
    const before = cart.cartItems.length;
    cart.cartItems = cart.cartItems.filter(
      (i) => i.productId.toString() !== productId,
    );
    if (cart.cartItems.length === before) {
      throw new NotFoundException('Product Not Found in Cart');
    }
    await this.calcTotals(cart);
    await cart.save();
    return {
      status: 200,
      message: 'Product removed from cart',
      data: await this.populated(cart),
    };
  }

  async clearCart(userId: string): Promise<void> {
    const cart = await this.getUserCart(userId);
    await this.cartModel.findByIdAndDelete(cart._id);
  }

  async applyCoupon(userId: string, applyCouponDto: ApplyCouponDto) {
    const cart = await this.getUserCart(userId);
    const coupon = await this.couponModel.findOne({
      name: applyCouponDto.couponName,
    });
    if (!coupon) {
      throw new HttpException('Invalid Coupon', 400);
    }
    if (new Date(coupon.expireDate) <= new Date()) {
      throw new HttpException('Coupon Expired', 400);
    }
    if (cart.coupons.some((c) => c.couponId.toString() === coupon.id)) {
      throw new HttpException('Coupon already applied', 400);
    }

    // Only one coupon is active at a time
    cart.coupons = [{ name: coupon.name, couponId: coupon.id }];
    await this.calcTotals(cart);
    await cart.save();
    return {
      status: 200,
      message: 'Coupon Applied',
      data: await this.populated(cart),
    };
  }

  // ===== Admin =====
  async findAll() {
    const carts = await this.cartModel
      .find()
      .select('-__v')
      .populate('user', 'name email');
    return {
      status: 200,
      message: 'Found Carts',
      length: carts.length,
      data: carts,
    };
  }

  async findOneByUser(userId: string) {
    const cart = await this.cartModel
      .findOne({ user: userId })
      .select('-__v')
      .populate('user', 'name email')
      .populate(
        'cartItems.productId',
        'title price priceAfterDiscount imageCover',
      );
    if (!cart) {
      throw new NotFoundException('Cart Not Found');
    }
    return { status: 200, message: 'Found Cart', data: cart };
  }
}
