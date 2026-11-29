import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateCartDto {
  @IsOptional()
  @IsNumber({}, { message: 'quantity Must be a Number' })
  @Min(1, { message: 'quantity must be at least 1' })
  quantity: number;

  @IsOptional()
  @IsString({ message: 'color Must be a String' })
  color: string;
}

export class ApplyCouponDto {
  @IsString({ message: 'couponName Must be a String' })
  couponName: string;
}
