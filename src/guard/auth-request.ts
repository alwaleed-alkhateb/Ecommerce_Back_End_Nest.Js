import type { Request } from 'express';

/** The claims signed into the access token by AuthService. */
export interface JwtUser {
  id: string;
  email: string;
  role: string;
}

/** A request that went through UsersGuard on a role-protected route. */
export type AuthRequest = Request & { user: JwtUser };
