import { Module } from '@nestjs/common';
import { setServers } from 'node:dns';
import { UserModule } from './user/user.module';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { MailerModule } from '@nestjs-modules/mailer';
import { CategoryModule } from './category/category.module';
import { SubCategoryModule } from './sub-category/sub-category.module';
import { BrandModule } from './brand/brand.module';
import { CouponModule } from './coupon/coupon.module';
import { ProductModule } from './product/product.module';
import { CartModule } from './cart/cart.module';
import { ReviewModule } from './review/review.module';
import { JwtModule } from '@nestjs/jwt';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      useFactory: () => {
        // mongodb+srv:// needs a DNS SRV lookup. Some routers refuse it
        // (querySrv EREFUSED); set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to
        // make Node use a public resolver for the app only.
        const servers = process.env.DNS_SERVERS?.split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (servers?.length) setServers(servers);
        return {
          uri: process.env.URI!,
          // Fail after 5s (default 30s) when the database can't be reached.
          serverSelectionTimeoutMS: 5000,
          // At most 20 connections per app instance (default 100).
          maxPoolSize: 20,
          // Retry a write once after a network blip, and confirm it only when
          // most replicas have it, so a failover doesn't lose it.
          retryWrites: true,
          writeConcern: { w: 'majority' as const },
        };
      },
    }),
    // Global so UsersGuard can inject JwtService in every module
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1h' },
    }),
    UserModule,
    AuthModule,
    MailerModule.forRoot({
      transport: {
        service: 'gmail',
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
        auth: {
          user: process.env.EMAIL,
          pass: process.env.PASSWORD,
        },
      },
    }),
    CategoryModule,
    SubCategoryModule,
    BrandModule,
    CouponModule,
    ProductModule,
    CartModule,
    ReviewModule,
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
