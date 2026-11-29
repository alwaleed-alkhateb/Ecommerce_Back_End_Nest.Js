export interface Category {
  _id: string;
  name: string;
  image?: string;
}

export interface Brand {
  _id: string;
  name?: string;
}

export interface Product {
  _id: string;
  title: string;
  description: string;
  quantity: number;
  imageCover: string;
  images?: string[];
  sold: number;
  price: number;
  priceAfterDiscount?: number;
  colors?: string[];
  // The list endpoint returns ids, the single-product endpoint populates them.
  category: string | Category | null;
  subCategory?: string | Category | null;
  brand?: string | Brand | null;
  ratingsAverage: number;
  ratingsQuantity: number;
}

/** The subset of a product the cart endpoints populate. */
export interface CartProduct {
  _id: string;
  title: string;
  price: number;
  priceAfterDiscount?: number;
  imageCover: string;
  quantity: number;
}

export interface CartItem {
  _id: string;
  // null when the product was deleted after being added to the cart
  productId: CartProduct | null;
  quantity: number;
  color: string;
}

export interface Cart {
  _id: string;
  cartItems: CartItem[];
  totalPrice: number;
  totalPriceAfterDiscount: number;
  coupons: { name: string; couponId: string }[];
}

export interface Review {
  _id: string;
  ratings: number; // 1-5 whole stars
  review?: string;
  createdAt: string;
  // Only the reviewer's name is public; null if the account no longer exists.
  user: { _id: string; name: string } | null;
}

export interface ListResponse<T> {
  status: number;
  message: string;
  length: number;
  /** Only some endpoints (e.g. users) report the unpaged total. */
  total?: number;
  data: T[];
}

export interface ItemResponse<T> {
  status: number;
  message: string;
  data: T;
}

export interface ProductQuery {
  keyword?: string;
  category?: string;
  sort?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  Role: 'user' | 'admin';
  active: 'active' | 'inactive';
  phone?: string;
  address?: string;
  age?: number;
  gender?: 'male' | 'female';
  createdAt: string;
}

/** Fields an admin can change; maps to UpdateUserDto on the API. */
export interface UserPatch {
  name?: string;
  email?: string;
  role?: 'user' | 'admin';
  active?: 'active' | 'inactive';
  phoneNumber?: string;
  address?: string;
  password?: string;
}
