import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, errorMessage } from '../api/client';
import type { Product } from '../api/types';
import Price from '../components/Price';
import ProductImage from '../components/ProductImage';
import Reviews from '../components/Reviews';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

type Load =
  | { status: 'loading' }
  | { status: 'ready'; product: Product }
  | { status: 'error'; message: string; notFound: boolean };

function nameOf(value: Product['category'] | Product['brand']): string | null {
  return value && typeof value === 'object' ? (value.name ?? null) : null;
}

export default function ProductPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [color, setColor] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoad({ status: 'loading' });
    setImageIndex(0);
    setQuantity(1);
    setMessage(null);
    api
      .product(id, controller.signal)
      .then((res) => {
        setColor(res.data.colors?.[0] ?? '');
        setLoad({ status: 'ready', product: res.data });
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        // An invalid id is a cast error (400/500) on the API, an unknown one is a 404.
        const notFound = e instanceof ApiError && [400, 404, 500].includes(e.status);
        setLoad({ status: 'error', message: errorMessage(e), notFound });
      });
    return () => controller.abort();
  }, [id]);

  if (load.status === 'loading') return <p className="muted" role="status">Loading…</p>;
  if (load.status === 'error') {
    return (
      <div className="empty">
        <p>{load.notFound ? 'This product could not be found.' : load.message}</p>
        <Link className="btn" to="/">
          Back to products
        </Link>
      </div>
    );
  }

  const { product } = load;
  const images = [product.imageCover, ...(product.images ?? [])].filter(
    (src, i, all) => src && all.indexOf(src) === i,
  );
  const inStock = product.quantity > 0;
  const category = nameOf(product.category);
  const brand = nameOf(product.brand);

  // After a review changes, refresh only the rating summary so the chosen
  // image, colour and quantity aren't reset.
  function refreshRatings() {
    api
      .product(id)
      .then((res) =>
        setLoad((current) =>
          current.status === 'ready'
            ? {
                status: 'ready',
                product: {
                  ...current.product,
                  ratingsAverage: res.data.ratingsAverage,
                  ratingsQuantity: res.data.ratingsQuantity,
                },
              }
            : current,
        ),
      )
      .catch(() => {
        /* the summary just stays as it was */
      });
  }

  async function addToCart() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setMessage(null);
    try {
      await cart.add(product._id, quantity, color);
      setMessage({ ok: true, text: 'Added to your cart.' });
    } catch (e) {
      setMessage({ ok: false, text: errorMessage(e) });
    }
  }

  return (
    <>
      <p>
        <Link to="/">← All products</Link>
      </p>
      <div className="detail">
        <div>
          <ProductImage
            className="detail-img"
            src={images[imageIndex]}
            alt={product.title}
          />
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className={`thumb ${i === imageIndex ? 'active' : ''}`}
                  aria-label={`Show image ${i + 1}`}
                  aria-pressed={i === imageIndex}
                  onClick={() => setImageIndex(i)}
                >
                  <ProductImage src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="info">
          <h1>{product.title}</h1>
          <p className="muted small">
            {[category, brand].filter(Boolean).join(' · ')}
            {product.ratingsQuantity > 0 &&
              ` ★ ${product.ratingsAverage.toFixed(1)} (${product.ratingsQuantity})`}
          </p>
          <p className="big">
            <Price price={product.price} priceAfterDiscount={product.priceAfterDiscount} />
          </p>
          <p>{product.description}</p>

          {product.colors && product.colors.length > 0 && (
            <div className="field">
              <label htmlFor="color">Color</label>
              <select id="color" value={color} onChange={(e) => setColor(e.target.value)}>
                {product.colors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {user?.role === 'admin' ? (
            <p className="alert">Admin accounts don't have a cart. Sign in as a customer to buy.</p>
          ) : (
            <>
              <div className="field">
                <label htmlFor="qty">Quantity</label>
                <input
                  id="qty"
                  type="number"
                  min={1}
                  max={product.quantity}
                  value={quantity}
                  disabled={!inStock}
                  onChange={(e) =>
                    setQuantity(
                      Math.min(product.quantity, Math.max(1, Math.floor(Number(e.target.value)) || 1)),
                    )
                  }
                />
                <span className="muted small">
                  {inStock ? `${product.quantity} in stock` : 'Out of stock'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={!inStock || cart.busy}
                onClick={addToCart}
              >
                {cart.busy ? 'Adding…' : 'Add to cart'}
              </button>
            </>
          )}

          {message && (
            <p className={`alert ${message.ok ? 'ok' : 'error'}`} role={message.ok ? 'status' : 'alert'}>
              {message.text}{' '}
              {message.ok && <Link to="/cart">View cart</Link>}
            </p>
          )}
        </div>
      </div>

      <Reviews productId={product._id} onChange={refreshRatings} />
    </>
  );
}
