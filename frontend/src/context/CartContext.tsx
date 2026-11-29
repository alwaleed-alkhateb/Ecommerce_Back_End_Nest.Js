import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from '../api/client';
import type { Cart } from '../api/types';
import { useAuth } from './AuthContext';

interface CartValue {
  cart: Cart | null;
  /** Total number of units across all lines. */
  count: number;
  /** True while the cart is first being fetched. */
  loading: boolean;
  /** True while a change is in flight, so controls can be disabled. */
  busy: boolean;
  /** Only accounts with the "user" role have a cart on the API. */
  canUseCart: boolean;
  add: (productId: string, quantity: number, color: string) => Promise<void>;
  setQuantity: (productId: string, quantity: number, color: string) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  clear: () => Promise<void>;
  applyCoupon: (name: string) => Promise<void>;
}

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const canUseCart = user?.role === 'user';
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canUseCart) {
      setCart(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .cart()
      .then((res) => {
        if (!cancelled) setCart(res.data);
      })
      .catch((error: unknown) => {
        // 404 just means this user has no cart yet.
        if (!cancelled && error instanceof ApiError && error.status === 404) setCart(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canUseCart, user?.id]);

  // Runs a cart mutation; the API answers with the updated cart.
  const mutate = useCallback(async (call: () => Promise<{ data: Cart }>) => {
    setBusy(true);
    try {
      setCart((await call()).data);
    } finally {
      setBusy(false);
    }
  }, []);

  const add = useCallback(
    (productId: string, quantity: number, color: string) =>
      mutate(() => api.addToCart(productId, quantity, color)),
    [mutate],
  );
  const setQuantity = useCallback(
    (productId: string, quantity: number, color: string) =>
      mutate(() => api.updateCartItem(productId, quantity, color)),
    [mutate],
  );
  const remove = useCallback(
    (productId: string) => mutate(() => api.removeCartItem(productId)),
    [mutate],
  );
  const applyCoupon = useCallback(
    (name: string) => mutate(() => api.applyCoupon(name)),
    [mutate],
  );
  const clear = useCallback(async () => {
    setBusy(true);
    try {
      await api.clearCart(); // the API deletes the cart document
      setCart(null);
    } finally {
      setBusy(false);
    }
  }, []);

  const count = useMemo(
    () =>
      (cart?.cartItems ?? []).reduce(
        (sum, item) => (item.productId ? sum + item.quantity : sum),
        0,
      ),
    [cart],
  );

  const value = useMemo(
    () => ({
      cart,
      count,
      loading,
      busy,
      canUseCart,
      add,
      setQuantity,
      remove,
      clear,
      applyCoupon,
    }),
    [cart, count, loading, busy, canUseCart, add, setQuantity, remove, clear, applyCoupon],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
