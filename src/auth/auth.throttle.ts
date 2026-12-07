import type { ThrottlerModuleOptions } from '@nestjs/throttler';

const MINUTE = 60 * 1000;

// Per visitor (IP address) and per route. Only routes that use ThrottlerGuard are limited.
export const AUTH_THROTTLE: ThrottlerModuleOptions = {
  throttlers: [{ ttl: 15 * MINUTE, limit: 10 }],
  errorMessage: 'Too many attempts, please try again later',
};

// New accounts are rarer than sign-ins, so sign-up gets a tighter limit.
export const SIGN_UP_LIMIT = { default: { ttl: 60 * MINUTE, limit: 5 } };
