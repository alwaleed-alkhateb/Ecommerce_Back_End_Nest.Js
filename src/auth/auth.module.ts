import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignupController } from './auth.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../user/user.schema';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AUTH_THROTTLE } from './auth.throttle';

@Module({
  imports: [
    ThrottlerModule.forRoot(AUTH_THROTTLE),
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [SignupController],
  providers: [AuthService],
})
export class AuthModule {}
