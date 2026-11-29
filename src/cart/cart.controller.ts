import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { ApplyCouponDto, CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { Roles } from '../guard/role.decorator';
import { UsersGuard } from '../guard/user.guard';
import type { AuthRequest } from '../guard/auth-request';

@Controller('v1/cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  //  @docs   User Can Apply a Coupon to the Cart
  //  @Route  POST /api/v1/cart/coupon
  //  @access Private [User]
  @Post('coupon')
  @Roles(['user'])
  @UseGuards(UsersGuard)
  applyCoupon(@Req() req: AuthRequest, @Body() applyCouponDto: ApplyCouponDto) {
    return this.cartService.applyCoupon(req.user.id, applyCouponDto);
  }

  //  @docs   User Can Add a Product to the Cart
  //  @Route  POST /api/v1/cart/:productId
  //  @access Private [User]
  @Post(':productId')
  @Roles(['user'])
  @UseGuards(UsersGuard)
  addToCart(
    @Req() req: AuthRequest,
    @Param('productId') productId: string,
    @Body() createCartDto: CreateCartDto,
  ) {
    return this.cartService.addToCart(req.user.id, productId, createCartDto);
  }

  //  @docs   User Can Get His Cart
  //  @Route  GET /api/v1/cart
  //  @access Private [User]
  @Get()
  @Roles(['user'])
  @UseGuards(UsersGuard)
  findMyCart(@Req() req: AuthRequest) {
    return this.cartService.findMyCart(req.user.id);
  }

  //  @docs   User Can Update Quantity of a Product in the Cart
  //  @Route  PATCH /api/v1/cart/:productId
  //  @access Private [User]
  @Patch(':productId')
  @Roles(['user'])
  @UseGuards(UsersGuard)
  updateItem(
    @Req() req: AuthRequest,
    @Param('productId') productId: string,
    @Body() updateCartDto: UpdateCartDto,
  ) {
    return this.cartService.updateItem(req.user.id, productId, updateCartDto);
  }

  //  @docs   User Can Clear His Cart
  //  @Route  DELETE /api/v1/cart
  //  @access Private [User]
  @Delete()
  @Roles(['user'])
  @UseGuards(UsersGuard)
  clearCart(@Req() req: AuthRequest) {
    return this.cartService.clearCart(req.user.id);
  }

  //  @docs   User Can Remove a Product from the Cart
  //  @Route  DELETE /api/v1/cart/:productId
  //  @access Private [User]
  @Delete(':productId')
  @Roles(['user'])
  @UseGuards(UsersGuard)
  removeItem(@Req() req: AuthRequest, @Param('productId') productId: string) {
    return this.cartService.removeItem(req.user.id, productId);
  }
}

@Controller('v1/cart/admin')
export class CartAdminController {
  constructor(private readonly cartService: CartService) {}

  //  @docs   Admin Can Get All Carts
  //  @Route  GET /api/v1/cart/admin
  //  @access Private [Admin]
  @Get()
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  findAll() {
    return this.cartService.findAll();
  }

  //  @docs   Admin Can Get the Cart of a User
  //  @Route  GET /api/v1/cart/admin/:userId
  //  @access Private [Admin]
  @Get(':userId')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  findOne(@Param('userId') userId: string) {
    return this.cartService.findOneByUser(userId);
  }
}
