import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  // Name
  @IsString() // 'Name must be a string'
  @MinLength(3) // 'Name must be at least 3 characters'
  @MaxLength(30) // 'Name must be at most 30 characters'
  name: string;
  // Email
  @IsString() // 'Email must be a string'
  @MinLength(0) // 'Email must be at least 0 characters'
  @IsEmail() // 'Email is not valid'
  email: string;
  // Password
  @IsString() // 'Password must be a string'
  @MinLength(3) // 'password must be at least 3 characters'
  @MaxLength(20) // 'password must be at most 20 characters'
  password: string;
  // Role
  @IsEnum(['user', 'admin'], { message: 'role must be user or admin' })
  @MinLength(0, { message: 'The role Must be Required' })
  @IsOptional()
  role: string;
  // Avatar
  @IsString({ message: 'avatar must be a string' })
  @IsUrl({}, { message: 'avatar must be a valid URL' })
  @IsOptional()
  avatar: string;
  //   Age
  @IsNumber({}, { message: 'age must be a number' })
  @IsOptional()
  age: number;
  // PhoneNumber
  @IsString({ message: 'phoneNumber must be a string' })
  @IsPhoneNumber('EG', {
    message: 'phoneNumber must be a Egyptian phone number',
  })
  @IsOptional()
  phoneNumber: string;
  // Address
  @IsString({ message: 'address must be a string' })
  @IsOptional()
  address: string;
  // Active
  @IsEnum(['active', 'inactive'], {
    message: 'active must be active or inactive',
  })
  @IsOptional()
  active: string;
  // Gender
  @IsEnum(['male', 'female'], { message: 'gender must be male or female' })
  @IsOptional()
  gender: string;
}
