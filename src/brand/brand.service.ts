import { PageQuery, paginate } from '../common/pagination';
import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Brand } from './brand.schema';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@Injectable()
export class BrandService {
  constructor(
    @InjectModel(Brand.name) private readonly brandModel: Model<Brand>,
  ) {}

  async create(createBrandDto: CreateBrandDto) {
    const exists = await this.brandModel.exists({ name: createBrandDto.name });
    if (exists) {
      throw new HttpException('Brand already exist', 400);
    }

    const brand = await this.brandModel.create(createBrandDto);
    return {
      status: 200,
      message: 'Brand created successfully',
      data: brand,
    };
  }

  async findAll(query: PageQuery = {}) {
    const { page, limit, skip } = paginate(query);
    const [brands, total] = await Promise.all([
      this.brandModel
        .find()
        .sort({ _id: 1 }) // a fixed order, so pages don't overlap
        .skip(skip)
        .limit(limit)
        .select('-__v'),
      this.brandModel.countDocuments(),
    ]);
    return {
      status: 200,
      message: 'Brands found',
      length: brands.length,
      total,
      page,
      isEmpty: brands.length > 0 ? 'false' : 'true',
      data: brands,
    };
  }

  async findOne(id: string) {
    const brand = await this.brandModel.findById(id).select('-__v');
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
    return { status: 200, message: 'Brand found', data: brand };
  }

  async update(id: string, updateBrandDto: UpdateBrandDto) {
    const brand = await this.brandModel.findById(id);
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    if (updateBrandDto.name && updateBrandDto.name !== brand.name) {
      const taken = await this.brandModel.exists({ name: updateBrandDto.name });
      if (taken) {
        throw new HttpException('Brand already exist', 400);
      }
    }

    const updated = await this.brandModel
      .findByIdAndUpdate(id, updateBrandDto, { new: true })
      .select('-__v');
    return {
      status: 200,
      message: 'Brand updated successfully',
      data: updated,
    };
  }

  async remove(id: string) {
    const brand = await this.brandModel.findByIdAndDelete(id);
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
    return { status: 200, message: 'Brand deleted successfully' };
  }
}
