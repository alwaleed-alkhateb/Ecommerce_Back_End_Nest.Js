import type { PageQuery } from '../common/pagination';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { BrandService } from './brand.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { Roles } from '../guard/role.decorator';
import { UsersGuard } from '../guard/user.guard';
import { ParseMongoIdPipe } from '../common/parse-mongo-id.pipe';

@Controller('v1/brand')
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  //  @docs   Admin Can create a new brand
  //  @Route  POST /v1/brand
  //  @access Private [Admin]
  @Post()
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  create(@Body() createBrandDto: CreateBrandDto) {
    return this.brandService.create(createBrandDto);
  }

  //  @docs   Any User Can get brands
  //  @Route  GET /v1/brand
  //  @access Public
  @Get()
  findAll(@Query() query: PageQuery) {
    return this.brandService.findAll(query);
  }

  //  @docs   Any User Can get a brand
  //  @Route  GET /v1/brand/:id
  //  @access Public
  @Get(':id')
  findOne(@Param('id', ParseMongoIdPipe) id: string) {
    return this.brandService.findOne(id);
  }

  //  @docs   Admin Can update a brand
  //  @Route  PATCH /v1/brand/:id
  //  @access Private [Admin]
  @Patch(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  update(
    @Param('id', ParseMongoIdPipe) id: string,
    @Body() updateBrandDto: UpdateBrandDto,
  ) {
    return this.brandService.update(id, updateBrandDto);
  }

  //  @docs   Admin Can delete a brand
  //  @Route  DELETE /v1/brand/:id
  //  @access Private [Admin]
  @Delete(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  remove(@Param('id', ParseMongoIdPipe) id: string) {
    return this.brandService.remove(id);
  }
}
