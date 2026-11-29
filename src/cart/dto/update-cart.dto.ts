import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class UpdateCartDto {
  @IsNumber({}, { message: 'quantity Must be a Number' })
  @Min(1, { message: 'quantity must be at least 1' })
  quantity: number;

  @IsOptional()
  @IsString({ message: 'color Must be a String' })
  color: string;
}
