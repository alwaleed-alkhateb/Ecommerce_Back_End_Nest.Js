import { HttpException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Product } from './product.schema';
import { Model } from 'mongoose';
import { Category } from '../category/category.schema';
import { SubCategory } from '../sub-category/sub-category.schema';
import { Brand } from '../brand/brand.schema';
import { Review } from '../review/review.schema';
import { isMongoId } from 'class-validator';

// Fields a client may filter on (public endpoint: everything else is ignored)
const FILTERABLE_FIELDS = [
  'price',
  'priceAfterDiscount',
  'quantity',
  'sold',
  'ratingsAverage',
  'ratingsQuantity',
  'category',
  'subCategory',
  'brand',
];
const NUMERIC_FIELDS = FILTERABLE_FIELDS.slice(0, 6);
const ID_FIELDS = FILTERABLE_FIELDS.slice(6);
const COMPARISON_OPERATORS = ['gte', 'lte', 'gt', 'lt'];

@Injectable()
export class ProductService {
  constructor(
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    @InjectModel(Category.name)
    private readonly categoryModule: Model<Category>,
    @InjectModel(SubCategory.name)
    private readonly subCategoryModule: Model<SubCategory>,
    @InjectModel(Brand.name)
    private readonly brandModule: Model<Brand>,
    @InjectModel(Review.name)
    private readonly reviewModule: Model<Review>,
  ) {}

  async create(createProductDto: CreateProductDto) {
    const product = await this.productModel.findOne({
      title: createProductDto.title,
    });
    const category = await this.categoryModule.findById(
      createProductDto.category,
    );

    if (product) {
      throw new HttpException('This Product already Exist', 400);
    }

    if (!category) {
      throw new HttpException('This Category not Exist', 400);
    }

    if (createProductDto.subCategory) {
      const subCategory = await this.subCategoryModule.findById(
        createProductDto.subCategory,
      );
      if (!subCategory) {
        throw new HttpException('This Sub Category not Exist', 400);
      }
    }
    if (createProductDto.brand) {
      const brand = await this.brandModule.findById(createProductDto.brand);
      if (!brand) {
        throw new HttpException('This Brand not Exist', 400);
      }
    }
    const priceAfterDiscount = createProductDto?.priceAfterDiscount || 0;
    if (createProductDto.price < priceAfterDiscount) {
      throw new HttpException(
        'Must be price After discount greater than price',
        400,
      );
    }

    const newProduct = await (
      await this.productModel.create(createProductDto)
    ).populate('category subCategory brand', '-__v');
    return {
      status: 200,
      message: 'Product created successfully',
      data: newProduct,
    };
  }

  async findAll(query: Record<string, unknown>) {
    // 1) filter: only known fields, and only plain values or comparison operators
    //    (?price[gte]=100). Anything else in the query string is ignored, so
    //    callers can't smuggle their own Mongo operators into the filter.
    const findData: Record<string, any> = {};
    const checked = (field: string, value: unknown): string => {
      if (typeof value !== 'string' || value === '') {
        throw new HttpException(`Invalid ${field}`, 400);
      }
      if (ID_FIELDS.includes(field) && !isMongoId(value)) {
        throw new HttpException(`Invalid ${field}`, 400);
      }
      if (NUMERIC_FIELDS.includes(field) && Number.isNaN(Number(value))) {
        throw new HttpException(`Invalid ${field}`, 400);
      }
      return value;
    };
    for (const field of FILTERABLE_FIELDS) {
      const value = query[field];
      if (value === undefined) continue;
      if (value !== null && typeof value === 'object') {
        const comparisons: Record<string, string> = {};
        for (const op of COMPARISON_OPERATORS) {
          const operand = (value as Record<string, unknown>)[op];
          if (operand !== undefined) {
            comparisons[`$${op}`] = checked(field, operand);
          }
        }
        if (Object.keys(comparisons).length > 0) findData[field] = comparisons;
      } else {
        findData[field] = checked(field, value);
      }
    }

    // 2) pagenation
    // Query-string values arrive as strings; Mongo needs real numbers for limit/skip
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 5));
    const skip = (page - 1) * limit;

    // 3) sorting
    const sort = query.sort ?? 'asc';
    if (sort !== 'asc' && sort !== 'desc') {
      throw new HttpException('Invalid sort', 400);
    }

    // 4) fields
    const fields =
      typeof query.fields === 'string' ? query.fields.split(',').join(' ') : ''; // description,title

    // 5) search
    if (typeof query.keyword === 'string' && query.keyword) {
      // Match the keyword literally (an unescaped "(" would otherwise be a 500)
      const keyword = query.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      findData.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }

    const [products, total] = await Promise.all([
      this.productModel
        .find(findData)
        .sort({ title: sort, _id: 1 })
        .skip(skip)
        .limit(limit)
        .select(fields),
      this.productModel.countDocuments(findData),
    ]);
    return {
      status: 200,
      message: 'Found Product',
      isEmpty: products.length > 0 ? 'false' : 'true',
      length: products.length,
      total,
      data: products,
    };
  }

  async findOne(id: string) {
    const product = await this.productModel
      .findById(id)
      .select('-__v')
      .populate('category subCategory brand', '-__v');
    if (!product) {
      throw new NotFoundException('Procut Not Found');
    }

    return {
      status: 200,
      message: 'Found a Product',
      data: product,
    };
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const product = await this.productModel.findById(id);

    if (!product) {
      throw new NotFoundException('Procut Not Found');
    }
    if (updateProductDto.category) {
      const category = await this.categoryModule.findById(
        updateProductDto.category,
      );
      if (!category) {
        throw new HttpException('This Category not Exist', 400);
      }
    }
    if (updateProductDto.subCategory) {
      const subCategory = await this.subCategoryModule.findById(
        updateProductDto.subCategory,
      );
      if (!subCategory) {
        throw new HttpException('This Sub Category not Exist', 400);
      }
    }
    if (updateProductDto.brand) {
      const brand = await this.brandModule.findById(updateProductDto.brand);
      if (!brand) {
        throw new HttpException('This Brand not Exist', 400);
      }
    }

    if (
      updateProductDto.sold !== undefined &&
      product.quantity < updateProductDto.sold
    ) {
      throw new HttpException('Thie Quantity is < sold', 400);
    }

    const price = updateProductDto?.price || product.price;
    const priceAfterDiscount =
      updateProductDto?.priceAfterDiscount || product.priceAfterDiscount;
    if (price < priceAfterDiscount) {
      throw new HttpException(
        'Must be price After discount greater than price',
        400,
      );
    }

    return {
      status: 200,
      message: 'Product Updated successfully',
      data: await this.productModel
        .findByIdAndUpdate(id, updateProductDto, {
          new: true,
        })
        .select('-__v')
        .populate('category subCategory brand', '-__v'),
    };
  }

  async remove(id: string): Promise<void> {
    const product = await this.productModel.findById(id);
    if (!product) {
      throw new NotFoundException('Procut Not Found');
    }

    await this.productModel.findByIdAndDelete(id);
    // Reviews are meaningless without their product
    await this.reviewModule.deleteMany({ product: id });
  }
}
