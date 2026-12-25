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
  Query,
} from '@nestjs/common';
import { SubCategoryService } from './sub-category.service';
import { SubCreateCategoryDto } from './dto/create-sub-category.dto';
import { UpdateSubCategoryDto } from './dto/update-sub-category.dto';
import { UsersGuard } from '../guard/user.guard';
import { Roles } from '../guard/role.decorator';

@Controller('v1/sub-category')
export class SubCategoryController {
  constructor(private readonly subCategoryService: SubCategoryService) {}

  //  @docs   Admin Can create a new sub category
  //  @Route  POST /api/v1/sub-category
  //  @access Private [Amdin]
  @Post()
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  create(
    @Body(new ValidationPipe({ forbidNonWhitelisted: true }))
    subCreateCategoryDto: SubCreateCategoryDto,
  ) {
    return this.subCategoryService.create(subCreateCategoryDto);
  }

  //  @docs   Any User Can get sub categorys
  //  @Route  GET /api/v1/sub-category
  //  @access Public
  @Get()
  findAll(@Query() query: PageQuery) {
    return this.subCategoryService.findAll(query);
  }

  //  @docs   Any User Can get any sub category
  //  @Route  GET /api/v1/sub-category/:id
  //  @access Public
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.subCategoryService.findOne(id);
  }

  //  @docs   Admin Can update any sub category
  //  @Route  UPDATE /api/v1/sub-category/:id
  //  @access Private [Amdin]
  @Patch(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  update(
    @Param('id') id: string,
    @Body(new ValidationPipe({ forbidNonWhitelisted: true }))
    UpdateSubCategoryDto: UpdateSubCategoryDto,
  ) {
    return this.subCategoryService.update(id, UpdateSubCategoryDto);
  }

  //  @docs   Admin Can delete any sub category
  //  @Route  DELETE /api/v1/sub-category/:id
  //  @access Private [Amdin]
  @Delete(':id')
  @Roles(['admin'])
  @UseGuards(UsersGuard)
  remove(@Param('id') id: string) {
    return this.subCategoryService.remove(id);
  }
}
