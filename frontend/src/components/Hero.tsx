import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Landing banner shown on the unfiltered first page of the shop. */
export default function Hero() {
  const { user } = useAuth();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-text">
        <p className="eyebrow">Welcome to Storefront</p>
        <h1 id="hero-title">Find what you love, all in one place</h1>
        <p className="hero-sub">
          Browse electronics, fashion, perfumes and more. Prices in SR, honest reviews from real
          customers.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="#products">
            Shop now
          </a>
          {!user && (
            <Link className="btn" to="/register">
              Create an account
            </Link>
          )}
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
    </section>
  );
}
