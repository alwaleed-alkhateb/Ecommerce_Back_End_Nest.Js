import { IsEmail, IsString, Length } from 'class-validator';

export class CreateAuthDto {
  @IsString()
  @Length(3, 30, { message: 'name must be between 3 and 30 characters' })
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @Length(6, 20, { message: 'password must be between 6 and 20 characters' })
  password: string;
}

export class ResetDto {
  @IsEmail()
  email: string;
}

export class VerifyCodeDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(6, 6, { message: 'code must be 6 characters' })
  code: string;
}

export class ChangePasswordDto {
  // The resetToken returned by POST /auth/verifyCode
  @IsString()
  token: string;

  @IsString()
  @Length(6, 20, { message: 'password must be between 6 and 20 characters' })
  password: string;
}

export class ActivateAccountDto {
  // The 6-digit code emailed by POST /auth/activation/send
  @IsString()
  @Length(6, 6, { message: 'code must be 6 characters' })
  code: string;
}
