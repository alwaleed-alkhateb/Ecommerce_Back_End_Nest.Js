import type { PageQuery } from '../common/pagination';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ValidationPipe,
  UseGuards,
  HttpException,
  Query,
} from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { Roles } from '../guard/role.decorator';
import { UsersGuard } from '../guard/user.guard';

@Controller('v1/coupon')
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  //  @docs   Admin Can create a new Coupon
  //  @Route  POST /api/v1/coupon
  //  @access Private [Amdin]
  @Post()
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  create(
    @Body(new ValidationPipe({ forbidNonWhitelisted: true }))
    createCouponDto: CreateCouponDto,
  ) {
    const isExpired = new Date(createCouponDto.expireDate) > new Date();
    if (!isExpired) {
      throw new HttpException("Coupon can't be expired", 400);
    }
    return this.couponService.create(createCouponDto);
  }

  //  @docs   Admin Can get all Coupons
  //  @Route  GET /api/v1/coupon
  //  @access Private [Amdin]
  @Get()
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  findAll(@Query() query: PageQuery) {
    return this.couponService.findAll(query);
  }

  //  @docs   Admin Can get one Coupon
  //  @Route  GET /api/v1/coupon
  //  @access Private [Amdin]
  @Get(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  findOne(@Param('id') id: string) {
    return this.couponService.findOne(id);
  }

  //  @docs   Admin can update a coupon
  //  @Route  PATCH /api/v1/coupon
  //  @access Private [admin]
  @Patch(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ forbidNonWhitelisted: true }))
    updateCouponDto: UpdateCouponDto,
  ) {
    // Only check the date when the admin is changing it.
    const isExpired =
      updateCouponDto.expireDate !== undefined &&
      new Date(updateCouponDto.expireDate) <= new Date();
    if (isExpired) {
      throw new HttpException("Coupon can't be expired", 400);
    }
    return this.couponService.update(id, updateCouponDto);
  }

  //  @docs   Admin can delete a Coupon
  //  @Route  DELETE /api/v1/coupon
  //  @access Private [admin]
  @Delete(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  remove(@Param('id') id: string) {
    return this.couponService.remove(id);
  }
}
