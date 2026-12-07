import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { SignupController } from './auth.controller';
import { AuthService } from './auth.service';
import { AUTH_THROTTLE } from './auth.throttle';

describe('auth attempt limits', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const ok = async () => ({ message: 'ok' });
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(AUTH_THROTTLE)],
      controllers: [SignupController],
      providers: [
        {
          provide: AuthService,
          useValue: { signIn: ok, signUp: ok, resetPassword: ok },
        },
        JwtService,
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const post = (path: string) =>
    request(app.getHttpServer()).post(`/auth/${path}`).send({});

  it('blocks the 11th sign-in attempt with 429', async () => {
    for (let i = 0; i < 10; i++)
      await post('signIn').expect((r) => {
        if (r.status === 429) throw new Error(`blocked too early (${i + 1})`);
      });
    const res = await post('signIn').expect(429);
    expect(res.body.message).toBe('Too many attempts, please try again later');
  });

  it('blocks the 6th sign-up attempt with 429', async () => {
    for (let i = 0; i < 5; i++) await post('signUp').expect(201);
    await post('signUp').expect(429);
  });

  it('counts each route on its own and leaves other routes alone', async () => {
    for (let i = 0; i < 6; i++) await post('signUp');
    await post('signIn').expect(201);
    for (let i = 0; i < 15; i++) await post('resetPassword').expect(201);
  });
});
