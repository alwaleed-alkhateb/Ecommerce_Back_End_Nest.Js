import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

type Doc = Record<string, any>;

// A tiny in-memory stand-in for the Mongoose User model: just the calls AuthService makes.
function createFakeUserModel() {
  const docs: Doc[] = [];
  let next = 1;
  const matches = (doc: Doc, filter: Doc) =>
    Object.entries(filter).every(([k, v]) => String(doc[k]) === String(v));
  const copy = (doc?: Doc) => (doc ? { ...doc } : null);

  return {
    docs,
    exists: async (filter: Doc) => {
      const doc = docs.find((d) => matches(d, filter));
      return doc ? { _id: doc._id } : null;
    },
    findOne: async (filter: Doc) => copy(docs.find((d) => matches(d, filter))),
    findById: async (id: string) => copy(docs.find((d) => d._id === id)),
    create: async (data: Doc) => {
      const id = `u${next++}`;
      const doc = {
        _id: id,
        id,
        Role: 'user',
        verificationAttempts: 0,
        ...data,
      };
      docs.push(doc);
      return { ...doc };
    },
    updateOne: async (filter: Doc, update: Doc) => {
      const doc = docs.find((d) => matches(d, filter));
      if (!doc) return;
      for (const [key, value] of Object.entries(update)) {
        if (key === '$inc') {
          for (const [field, by] of Object.entries(value as Doc)) {
            doc[field] = (doc[field] ?? 0) + (by as number);
          }
        } else {
          doc[key] = value;
        }
      }
    },
  };
}

describe('AuthService', () => {
  let model: ReturnType<typeof createFakeUserModel>;
  let mailer: { sendMail: jest.Mock };
  let jwt: JwtService;
  let service: AuthService;

  const lastEmailedCode = () => {
    const text: string = mailer.sendMail.mock.calls.at(-1)[0].text;
    return /(\d{6})/.exec(text)![1];
  };
  const stored = () => model.docs[0];

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test-secret';
    model = createFakeUserModel();
    mailer = { sendMail: jest.fn().mockResolvedValue(undefined) };
    jwt = new JwtService();
    service = new AuthService(model as any, jwt, mailer as any);
    await service.signUp({
      name: 'Test User',
      email: 'user@example.test',
      password: 'old-password',
    });
  });

  describe('signUp / signIn', () => {
    it('stores a hash, never the plain password, and returns a token', async () => {
      expect(stored().password).not.toBe('old-password');
      expect(stored().name).toBe('Test User');
      const { access_token } = await service.signIn({
        email: 'user@example.test',
        password: 'old-password',
      });
      expect(access_token).toBeTruthy();
    });

    it('rejects a duplicate email with 409', async () => {
      await expect(
        service.signUp({
          name: 'Other',
          email: 'user@example.test',
          password: 'whatever1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('rejects a wrong password', async () => {
      await expect(
        service.signIn({ email: 'user@example.test', password: 'nope-nope' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('answers an unknown email exactly like a wrong password', async () => {
      const failure = (email: string) =>
        service
          .signIn({ email, password: 'nope-nope' })
          .then(() => null)
          .catch((e: UnauthorizedException) => e.getResponse());
      const wrongPassword = await failure('user@example.test');

      expect(wrongPassword).toMatchObject({
        statusCode: 401,
        message: 'Wrong email or password',
      });
      expect(await failure('nobody@example.test')).toEqual(wrongPassword);
    });
  });

  describe('resetPassword', () => {
    it('emails the code, stores only its hash and does not return it', async () => {
      const res = await service.resetPassword({ email: 'user@example.test' });
      const code = lastEmailedCode();

      expect(JSON.stringify(res)).not.toContain(code);
      expect(stored().verificationCode).toBeTruthy();
      expect(stored().verificationCode).not.toBe(code);
      expect(stored().verificationCodeExpires.getTime()).toBeGreaterThan(
        Date.now(),
      );
    });

    it('answers the same for unknown emails and sends nothing', async () => {
      const known = await service.resetPassword({ email: 'user@example.test' });
      mailer.sendMail.mockClear();
      const unknown = await service.resetPassword({
        email: 'nobody@example.test',
      });

      expect(unknown).toEqual(known);
      expect(mailer.sendMail).not.toHaveBeenCalled();
    });
  });

  describe('verifyCode', () => {
    beforeEach(async () => {
      await service.resetPassword({ email: 'user@example.test' });
    });

    it('returns a reset token for the right code and consumes the code', async () => {
      const res = await service.verifyCode({
        email: 'user@example.test',
        code: lastEmailedCode(),
      });
      expect(res.resetToken).toBeTruthy();
      expect(stored().verificationCode).toBeNull();
    });

    it('rejects a wrong code and counts the attempt', async () => {
      await expect(
        service.verifyCode({ email: 'user@example.test', code: '000000' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(stored().verificationAttempts).toBe(1);
    });

    it('locks the code after 5 wrong guesses, even for the right code', async () => {
      const right = lastEmailedCode();
      const wrong = right === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i++) {
        await expect(
          service.verifyCode({ email: 'user@example.test', code: wrong }),
        ).rejects.toBeInstanceOf(UnauthorizedException);
      }
      await expect(
        service.verifyCode({ email: 'user@example.test', code: right }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects an expired code', async () => {
      stored().verificationCodeExpires = new Date(Date.now() - 1000);
      await expect(
        service.verifyCode({
          email: 'user@example.test',
          code: lastEmailedCode(),
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a code for an account that never requested one', async () => {
      await expect(
        service.verifyCode({ email: 'nobody@example.test', code: '123456' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    async function getResetToken() {
      await service.resetPassword({ email: 'user@example.test' });
      const { resetToken } = await service.verifyCode({
        email: 'user@example.test',
        code: lastEmailedCode(),
      });
      return resetToken;
    }

    it('changes the password with a valid reset token', async () => {
      const token = await getResetToken();
      await service.changePassword({ token, password: 'brand-new-pw' });

      await expect(
        service.signIn({
          email: 'user@example.test',
          password: 'old-password',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      const { access_token } = await service.signIn({
        email: 'user@example.test',
        password: 'brand-new-pw',
      });
      expect(access_token).toBeTruthy();
    });

    it('cannot be done with just an email (the old, insecure contract)', async () => {
      await expect(
        service.changePassword({
          token: undefined as unknown as string,
          password: 'hijacked-pw',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a garbage token', async () => {
      await expect(
        service.changePassword({ token: 'not.a.jwt', password: 'hijacked-pw' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a normal login token', async () => {
      const { access_token } = await service.signIn({
        email: 'user@example.test',
        password: 'old-password',
      });
      await expect(
        service.changePassword({
          token: access_token,
          password: 'hijacked-pw',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('works only once: the token dies when the password changes', async () => {
      const token = await getResetToken();
      await service.changePassword({ token, password: 'brand-new-pw' });
      await expect(
        service.changePassword({ token, password: 'second-attempt' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('account activation', () => {
    const id = () => stored()._id as string;
    beforeEach(() => {
      stored().active = 'inactive';
    });

    it('emails a code, stores only its hash, and activates with it', async () => {
      const res = await service.sendActivationCode(id());
      const code = lastEmailedCode();
      expect(JSON.stringify(res)).not.toContain(code);
      expect(stored().activationCode).not.toBe(code);

      await service.activateAccount(id(), { code });
      expect(stored().active).toBe('active');
      expect(stored().activationCode).toBeNull();
    });

    it('rejects a wrong code and keeps the account inactive', async () => {
      await service.sendActivationCode(id());
      await expect(
        service.activateAccount(id(), { code: '000000' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(stored().active).toBe('inactive');
      expect(stored().activationAttempts).toBe(1);
    });

    it('rejects an expired code', async () => {
      await service.sendActivationCode(id());
      const code = lastEmailedCode();
      stored().activationCodeExpires = new Date(Date.now() - 1000);
      await expect(
        service.activateAccount(id(), { code }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('locks the code after 5 wrong guesses', async () => {
      await service.sendActivationCode(id());
      const code = lastEmailedCode();
      for (let i = 0; i < 5; i++) {
        await service.activateAccount(id(), { code: '000000' }).catch(() => {});
      }
      await expect(
        service.activateAccount(id(), { code }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(stored().active).toBe('inactive');
    });

    it('is not usable as a password-reset code', async () => {
      await service.sendActivationCode(id());
      await expect(
        service.verifyCode({
          email: 'user@example.test',
          code: lastEmailedCode(),
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('refuses to send a code to an already active account', async () => {
      stored().active = 'active';
      await expect(service.sendActivationCode(id())).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
