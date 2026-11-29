import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ReviewService } from './review.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Roles } from '../guard/role.decorator';
import { UsersGuard } from '../guard/user.guard';
import type { AuthRequest } from '../guard/auth-request';
import { ParseMongoIdPipe } from '../common/parse-mongo-id.pipe';

@Controller('v1/review')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  //  @docs   A customer can review a product (one review per product)
  //  @Route  POST /v1/review
  //  @access Private [User]
  @Post()
  @Roles(['user'])
  @UseGuards(UsersGuard)
  create(@Req() req: AuthRequest, @Body() createReviewDto: CreateReviewDto) {
    return this.reviewService.create(req.user.id, createReviewDto);
  }

  //  @docs   Anyone can read reviews, optionally for one product
  //  @Route  GET /v1/review?product=<id>&page=&limit=
  //  @access Public
  @Get()
  findAll(@Query() query: { product?: string; page?: string; limit?: string }) {
    return this.reviewService.findAll(query);
  }

  //  @docs   Anyone can read a review
  //  @Route  GET /v1/review/:id
  //  @access Public
  @Get(':id')
  findOne(@Param('id', ParseMongoIdPipe) id: string) {
    return this.reviewService.findOne(id);
  }

  //  @docs   A customer can edit their own review
  //  @Route  PATCH /v1/review/:id
  //  @access Private [User]
  @Patch(':id')
  @Roles(['user'])
  @UseGuards(UsersGuard)
  update(
    @Req() req: AuthRequest,
    @Param('id', ParseMongoIdPipe) id: string,
    @Body() updateReviewDto: UpdateReviewDto,
  ) {
    return this.reviewService.update(id, req.user, updateReviewDto);
  }

  //  @docs   A customer can delete their own review; an admin can delete any
  //  @Route  DELETE /v1/review/:id
  //  @access Private [User, Admin]
  @Delete(':id')
  @Roles(['user', 'admin'])
  @UseGuards(UsersGuard)
  remove(@Req() req: AuthRequest, @Param('id', ParseMongoIdPipe) id: string) {
    return this.reviewService.remove(id, req.user);
  }
}
