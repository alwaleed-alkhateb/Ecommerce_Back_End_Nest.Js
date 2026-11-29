import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  CreateAuthDto,
  ResetDto,
  VerifyCodeDto,
} from './dto/create-auth.dto';
import { SignInDto } from './dto/signIn-dto';

@Controller('auth')
export class SignupController {
  constructor(private readonly authService: AuthService) {}

  //  @docs   Create a customer account
  //  @Route  POST /auth/signUp
  //  @access Public
  @Post('signUp')
  async signUp(@Body() createAuthDto: CreateAuthDto) {
    return await this.authService.signUp(createAuthDto);
  }

  //  @docs   Sign in and get an access token
  //  @Route  POST /auth/signIn
  //  @access Public
  @Post('signIn')
  async signIn(@Body() signInDto: SignInDto) {
    return await this.authService.signIn(signInDto);
  }

  //  @docs   Step 1 of a password reset: email a 6-digit code
  //  @Route  POST /auth/resetPassword
  //  @access Public
  @Post('resetPassword')
  async resetPassword(@Body() resetDto: ResetDto) {
    return await this.authService.resetPassword(resetDto);
  }

  //  @docs   Step 2: exchange the emailed code for a short-lived reset token
  //  @Route  POST /auth/verifyCode
  //  @access Public
  @Post('verifyCode')
  async verifyCode(@Body() verifyDto: VerifyCodeDto) {
    return await this.authService.verifyCode(verifyDto);
  }

  //  @docs   Step 3: set a new password using the reset token
  //  @Route  POST /auth/change-password
  //  @access Public (requires a valid reset token)
  @Post('change-password')
  async changePassword(@Body() changePasswordDto: ChangePasswordDto) {
    return await this.authService.changePassword(changePasswordDto);
  }
}
