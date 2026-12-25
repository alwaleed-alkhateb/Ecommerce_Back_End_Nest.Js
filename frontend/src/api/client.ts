import type {
  AdminUser,
  Cart,
  Category,
  ItemResponse,
  ListResponse,
  Product,
  ProductQuery,
  Review,
  UserPatch,
} from './types';

const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(
  /\/+$/,
  '',
);
const TOKEN_KEY = 'token';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

// Storage can throw (private mode, blocked site data), so every access is guarded.
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

let unauthorizedHandler: (() => void) | null = null;
/** Called when an authenticated request comes back 401 (expired/invalid token). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** Send the stored token (default). Login/register opt out. */
  auth?: boolean;
  signal?: AbortSignal;
}

const TIMEOUT_MS = 10_000;

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true, signal } = options;

  const url = new URL(BASE + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  // Give up after 10s instead of waiting forever. The caller's own signal
  // (e.g. leaving the page) still cancels the request.
  const timeout = AbortSignal.timeout(TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    // Some endpoints (e.g. DELETE /v1/cart) answer with an empty body.
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (timeout.aborted) {
      throw new ApiError(0, 'The server took too long to answer. Please try again.');
    }
    throw new ApiError(0, `Cannot reach the server at ${BASE}. Is the API running?`);
  }

  let data: unknown;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
  }

  if (!response.ok) {
    const raw = (data as { message?: string | string[] } | undefined)?.message;
    const message = Array.isArray(raw)
      ? raw.join(', ')
      : (raw ?? (response.statusText || `Request failed (${response.status})`));
    if (response.status === 401 && token) unauthorizedHandler?.();
    throw new ApiError(response.status, message);
  }
  return data as T;
}

export const api = {
  // auth
  login: (email: string, password: string) =>
    request<{ message: string; access_token: string }>('/auth/signIn', {
      method: 'POST',
      body: { email, password },
      auth: false,
    }),
  register: (name: string, email: string, password: string) =>
    request<unknown>('/auth/signUp', {
      method: 'POST',
      body: { name, email, password },
      auth: false,
    }),

  // catalogue
  categories: (signal?: AbortSignal) =>
    request<ListResponse<Category>>('/v1/category', { signal }),
  products: (query: ProductQuery, signal?: AbortSignal) =>
    request<ListResponse<Product>>('/v1/product', {
      query: { ...query },
      signal,
    }),
  product: (id: string, signal?: AbortSignal) =>
    request<ItemResponse<Product>>(`/v1/product/${encodeURIComponent(id)}`, { signal }),

  // cart (role "user" only)
  cart: () => request<ItemResponse<Cart>>('/v1/cart'),
  addToCart: (productId: string, quantity: number, color: string) =>
    request<ItemResponse<Cart>>(`/v1/cart/${encodeURIComponent(productId)}`, {
      method: 'POST',
      body: color ? { quantity, color } : { quantity },
    }),
  updateCartItem: (productId: string, quantity: number, color: string) =>
    request<ItemResponse<Cart>>(`/v1/cart/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: { quantity, color },
    }),
  removeCartItem: (productId: string) =>
    request<ItemResponse<Cart>>(`/v1/cart/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    }),
  clearCart: () => request<void>('/v1/cart', { method: 'DELETE' }),
  applyCoupon: (couponName: string) =>
    request<ItemResponse<Cart>>('/v1/cart/coupon', {
      method: 'POST',
      body: { couponName },
    }),

  // reviews: public to read; "user" accounts write; admins can also delete
  reviews: (productId: string, signal?: AbortSignal) =>
    request<ListResponse<Review>>('/v1/review', {
      query: { product: productId, limit: 50 },
      signal,
    }),
  createReview: (product: string, ratings: number, review: string) =>
    request<ItemResponse<Review>>('/v1/review', {
      method: 'POST',
      body: review ? { product, ratings, review } : { product, ratings },
    }),
  updateReview: (id: string, ratings: number, review: string) =>
    request<ItemResponse<Review>>(`/v1/review/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { ratings, review },
    }),
  deleteReview: (id: string) =>
    request<ItemResponse<unknown>>(`/v1/review/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // own account (any signed-in user)
  me: (signal?: AbortSignal) => request<AdminUser>('/v1/userMe', { signal }),
  updateMe: (name: string) =>
    request<AdminUser>('/v1/userMe', { method: 'PATCH', body: { name } }),
  sendActivationCode: () =>
    request<{ message: string }>('/auth/activation/send', { method: 'POST' }),
  activateAccount: (code: string) =>
    request<{ message: string }>('/auth/activation/verify', {
      method: 'POST',
      body: { code },
    }),

  // user management (admin only)
  users: (
    query: { page?: number; limit?: number; keyword?: string },
    signal?: AbortSignal,
  ) => request<ListResponse<AdminUser>>('/user', { query: { ...query }, signal }),
  updateUser: (id: string, patch: UserPatch) =>
    request<ItemResponse<AdminUser>>(`/user/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
    }),
  deleteUser: (id: string) =>
    request<ItemResponse<unknown>>(`/user/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
