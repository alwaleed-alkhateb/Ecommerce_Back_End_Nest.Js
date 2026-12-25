import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { MailerService } from '@nestjs-modules/mailer';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { Model } from 'mongoose';
import { User, UserDocument } from '../user/user.schema';
import {
  ActivateAccountDto,
  ChangePasswordDto,
  CreateAuthDto,
  ResetDto,
  VerifyCodeDto,
} from './dto/create-auth.dto';
import { SignInDto } from './dto/signIn-dto';

const CODE_TTL_MS = 10 * 60 * 1000; // how long the emailed code is valid
const MAX_CODE_ATTEMPTS = 5; // wrong guesses before the code is thrown away
const RESET_TOKEN_TTL = '10m';
// Compared against when the email is unknown, so that case takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private user: Model<User>,
    private jwtService: JwtService,
    private mailerService: MailerService,
  ) {}

  // Reset tokens use their own secret so they can never be used as a login token.
  private resetSecret() {
    return `${process.env.JWT_SECRET}.password-reset`;
  }

  // The tail of the current password hash. A reset token embeds it, so it stops
  // working the moment the password changes (i.e. it is single-use).
  private fingerprint(passwordHash: string) {
    return passwordHash.slice(-12);
  }

  private async clearCode(id: unknown) {
    await this.user.updateOne(
      { _id: id },
      {
        verificationCode: null,
        verificationCodeExpires: null,
        verificationAttempts: 0,
      },
    );
  }

  // Sends the email in the background: the request doesn't wait for the mail
  // server, and a mail failure is logged instead of turning into a 500.
  // The code is already saved, so the user can simply ask for a new one.
  private sendMailInBackground(to: string, subject: string, text: string) {
    void Promise.resolve()
      .then(() =>
        this.mailerService.sendMail({
          from: process.env.EMAIL,
          to,
          subject,
          text,
        }),
      )
      .catch((error: unknown) => {
        this.logger.error(
          `Could not send "${subject}" email: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
  }

  async signUp(createAuthDto: CreateAuthDto) {
    const isEmailExist = await this.user.exists({ email: createAuthDto.email });
    if (isEmailExist) {
      throw new ConflictException('Email already exists');
    }

    const hashPassword = await bcrypt.hash(createAuthDto.password, 10);

    let user: UserDocument;
    try {
      user = await this.user.create({
        name: createAuthDto.name,
        email: createAuthDto.email,
        password: hashPassword,
      });
    } catch (error) {
      // Two sign-ups racing past the check above hit the unique index.
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }

    const payload = { id: user._id, email: user.email, role: user.Role };
    const token = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET!,
    });

    return {
      message: 'User created successfully',
      data: user,
      token,
    };
  }

  async signIn(signInDto: SignInDto) {
    const user = await this.user.findOne({ email: signInDto.email });
    // Same answer for an unknown email and a wrong password, so emails can't be enumerated.
    const isMatch = await bcrypt.compare(
      signInDto.password,
      user?.password ?? DUMMY_HASH,
    );
    if (!user || !isMatch) {
      throw new UnauthorizedException('Wrong email or password');
    }

    const payload = { id: user._id, email: user.email, role: user.Role };
    const token = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET!,
    });

    return {
      message: 'user sign in',
      access_token: token,
    };
  }

  async resetPassword(resetDto: ResetDto) {
    // Same answer whether or not the account exists, so emails can't be enumerated.
    const response = {
      status: 200,
      message: 'If this email is registered, a reset code has been sent',
    };

    const user = await this.user.findOne({ email: resetDto.email });
    if (!user) {
      return response;
    }

    const code = randomInt(100000, 1000000).toString();
    await this.user.updateOne(
      { _id: user._id },
      {
        verificationCode: await bcrypt.hash(code, 10),
        verificationCodeExpires: new Date(Date.now() + CODE_TTL_MS),
        verificationAttempts: 0,
      },
    );

    this.sendMailInBackground(
      resetDto.email,
      'Password Reset Code',
      `Your password reset code is: ${code}. It expires in 10 minutes.`,
    );

    // The code is only ever delivered by email, never in the response.
    return response;
  }

  async verifyCode({ email, code }: VerifyCodeDto) {
    const invalid = () => new UnauthorizedException('Invalid or expired code');

    const user = await this.user.findOne({ email });
    if (
      !user ||
      !user.verificationCode ||
      !user.verificationCodeExpires ||
      user.verificationCodeExpires.getTime() < Date.now()
    ) {
      throw invalid();
    }
    if ((user.verificationAttempts ?? 0) >= MAX_CODE_ATTEMPTS) {
      await this.clearCode(user._id);
      throw invalid();
    }

    const isMatch = await bcrypt.compare(code, user.verificationCode);
    if (!isMatch) {
      await this.user.updateOne(
        { _id: user._id },
        { $inc: { verificationAttempts: 1 } },
      );
      throw invalid();
    }

    await this.clearCode(user._id);
    const resetToken = await this.jwtService.signAsync(
      {
        id: user.id,
        purpose: 'password-reset',
        v: this.fingerprint(user.password),
      },
      { secret: this.resetSecret(), expiresIn: RESET_TOKEN_TTL },
    );

    return {
      status: 200,
      message: 'Code verified successfully',
      resetToken,
    };
  }

  async changePassword({ token, password }: ChangePasswordDto) {
    const invalid = () =>
      new UnauthorizedException('Invalid or expired reset token');

    let payload: { id?: string; purpose?: string; v?: string };
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.resetSecret(),
      });
    } catch {
      throw invalid();
    }
    if (payload.purpose !== 'password-reset') {
      throw invalid();
    }

    const user = await this.user.findById(payload.id);
    if (!user || payload.v !== this.fingerprint(user.password)) {
      throw invalid();
    }

    await this.user.updateOne(
      { _id: user._id },
      { password: await bcrypt.hash(password, 10) },
    );

    return {
      status: 200,
      message: 'Password changed successfully',
    };
  }

  // Account activation: the signed-in user asks for a code by email, then
  // sends it back to flip their account to "active".
  async sendActivationCode(userId: string) {
    const user = await this.user.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.active === 'active') {
      throw new BadRequestException('Account is already active');
    }

    const code = randomInt(100000, 1000000).toString();
    await this.user.updateOne(
      { _id: user._id },
      {
        activationCode: await bcrypt.hash(code, 10),
        activationCodeExpires: new Date(Date.now() + CODE_TTL_MS),
        activationAttempts: 0,
      },
    );

    this.sendMailInBackground(
      user.email,
      'Activate your account',
      `Your activation code is: ${code}. It expires in 10 minutes.`,
    );

    return { status: 200, message: 'An activation code has been sent' };
  }

  async activateAccount(userId: string, { code }: ActivateAccountDto) {
    const invalid = () => new UnauthorizedException('Invalid or expired code');

    const user = await this.user.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.active === 'active') {
      throw new BadRequestException('Account is already active');
    }
    if (
      !user.activationCode ||
      !user.activationCodeExpires ||
      user.activationCodeExpires.getTime() < Date.now()
    ) {
      throw invalid();
    }

    const clear = () =>
      this.user.updateOne(
        { _id: user._id },
        {
          activationCode: null,
          activationCodeExpires: null,
          activationAttempts: 0,
        },
      );
    if ((user.activationAttempts ?? 0) >= MAX_CODE_ATTEMPTS) {
      await clear();
      throw invalid();
    }
    if (!(await bcrypt.compare(code, user.activationCode))) {
      await this.user.updateOne(
        { _id: user._id },
        { $inc: { activationAttempts: 1 } },
      );
      throw invalid();
    }

    await clear();
    await this.user.updateOne({ _id: user._id }, { active: 'active' });
    return { status: 200, message: 'Account activated successfully' };
  }
}
