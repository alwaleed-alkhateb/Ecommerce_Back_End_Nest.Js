import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { money, unitPrice } from '../api/format';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { user } = useAuth();
  const cart = useCart();
  const [coupon, setCoupon] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Wraps a cart action so a failure shows up inline instead of being swallowed.
  async function act(action: () => Promise<void>, success = '') {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function onCoupon(event: FormEvent) {
    event.preventDefault();
    const name = coupon.trim();
    if (!name) return;
    await act(async () => {
      await cart.applyCoupon(name);
      setCoupon('');
    }, 'Coupon applied.');
  }

  if (user?.role === 'admin') {
    return (
      <div className="empty">
        <h1>Cart</h1>
        <p>Admin accounts don't have a cart. Sign in with a customer account to shop.</p>
      </div>
    );
  }
  if (cart.loading) return <p className="muted" role="status">Loading your cart…</p>;

  // A product deleted after being added comes back as null; it is skipped here and
  // dropped from the totals by the API.
  const items = (cart.cart?.cartItems ?? []).filter((item) => item.productId);

  if (!cart.cart || items.length === 0) {
    return (
      <div className="empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Browse the catalogue and add something you like.</p>
        <Link className="btn btn-primary" to="/">
          Shop products
        </Link>
      </div>
    );
  }

  const { totalPrice, totalPriceAfterDiscount, coupons } = cart.cart;
  const discount = totalPrice - totalPriceAfterDiscount;

  return (
    <>
      <h1>Your cart</h1>
      <div className="cart">
        <ul className="lines">
          {items.map((item) => {
            const product = item.productId!;
            return (
              <li key={item._id} className="line">
                <ProductImage className="line-img" src={product.imageCover} alt="" />
                <div className="line-info">
                  <Link to={`/product/${product._id}`}>{product.title}</Link>
                  {item.color && <div className="muted small">Color: {item.color}</div>}
                  <div className="muted small">{money(unitPrice(product))} each</div>
                  <button
                    type="button"
                    className="link-btn"
                    disabled={cart.busy}
                    onClick={() => act(() => cart.remove(product._id))}
                  >
                    Remove
                  </button>
                </div>
                <div className="stepper" role="group" aria-label={`Quantity of ${product.title}`}>
                  <button
                    type="button"
                    className="btn"
                    aria-label="Decrease quantity"
                    disabled={cart.busy || item.quantity <= 1}
                    onClick={() => act(() => cart.setQuantity(product._id, item.quantity - 1, item.color))}
                  >
                    −
                  </button>
                  <output aria-live="polite">{item.quantity}</output>
                  <button
                    type="button"
                    className="btn"
                    aria-label="Increase quantity"
                    disabled={cart.busy || item.quantity >= product.quantity}
                    onClick={() => act(() => cart.setQuantity(product._id, item.quantity + 1, item.color))}
                  >
                    +
                  </button>
                </div>
                <strong className="line-total">{money(unitPrice(product) * item.quantity)}</strong>
              </li>
            );
          })}
        </ul>

        <aside className="summary" aria-label="Order summary">
          <h2>Summary</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{money(totalPrice)}</dd>
            </div>
            {discount > 0 && (
              <div>
                <dt>Coupon{coupons[0] ? ` (${coupons[0].name})` : ''}</dt>
                <dd>−{money(discount)}</dd>
              </div>
            )}
            <div className="total">
              <dt>Total</dt>
              <dd>{money(totalPriceAfterDiscount)}</dd>
            </div>
          </dl>

          <form className="coupon" onSubmit={onCoupon}>
            <label className="sr-only" htmlFor="coupon">
              Coupon code
            </label>
            <input
              id="coupon"
              placeholder="Coupon code"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
            />
            <button type="submit" className="btn" disabled={cart.busy || !coupon.trim()}>
              Apply
            </button>
          </form>

          {error && (
            <p className="alert error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="alert ok" role="status">
              {notice}
            </p>
          )}

          {/* The API has no orders endpoint yet, so there is nothing to check out to. */}
          <button type="button" className="btn btn-primary btn-lg" disabled title="Checkout isn't available yet">
            Checkout (coming soon)
          </button>
          <button
            type="button"
            className="link-btn"
            disabled={cart.busy}
            onClick={() => act(() => cart.clear())}
          >
            Clear cart
          </button>
        </aside>
      </div>
    </>
  );
}
