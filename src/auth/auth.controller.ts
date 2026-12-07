import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UsersGuard } from '../guard/user.guard';
import { Roles } from '../guard/role.decorator';
import type { AuthRequest } from '../guard/auth-request';
import { AuthService } from './auth.service';
import {
  ActivateAccountDto,
  ChangePasswordDto,
  CreateAuthDto,
  ResetDto,
  VerifyCodeDto,
} from './dto/create-auth.dto';
import { SignInDto } from './dto/signIn-dto';
import { SIGN_UP_LIMIT } from './auth.throttle';

@Controller('auth')
export class SignupController {
  constructor(private readonly authService: AuthService) {}

  //  @docs   Create a customer account
  //  @Route  POST /auth/signUp
  //  @access Public (5 attempts per hour)
  @Post('signUp')
  @UseGuards(ThrottlerGuard)
  @Throttle(SIGN_UP_LIMIT)
  async signUp(@Body() createAuthDto: CreateAuthDto) {
    return await this.authService.signUp(createAuthDto);
  }

  //  @docs   Sign in and get an access token
  //  @Route  POST /auth/signIn
  //  @access Public (10 attempts per 15 minutes)
  @Post('signIn')
  @UseGuards(ThrottlerGuard)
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

  //  @docs   Email the signed-in user an account activation code
  //  @Route  POST /auth/activation/send
  //  @access Private [user, admin]
  @Post('activation/send')
  @Roles(['user', 'admin'])
  @UseGuards(UsersGuard)
  async sendActivationCode(@Req() req: AuthRequest) {
    return await this.authService.sendActivationCode(req.user.id);
  }

  //  @docs   Activate the account with the emailed code
  //  @Route  POST /auth/activation/verify
  //  @access Private [user, admin]
  @Post('activation/verify')
  @Roles(['user', 'admin'])
  @UseGuards(UsersGuard)
  async activateAccount(
    @Req() req: AuthRequest,
    @Body() dto: ActivateAccountDto,
  ) {
    return await this.authService.activateAccount(req.user.id, dto);
  }
}
