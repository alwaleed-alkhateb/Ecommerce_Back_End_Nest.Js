import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CategoryBar from './CategoryBar';
import { useCart } from '../context/CartContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  return (
    <>
      <header className="site-header">
        <div className="container bar">
          <Link to="/" className="logo">
            Storefront
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Products
            </NavLink>
            {/* Admin accounts have no cart on the API, so the link is hidden for them */}
            {user?.role !== 'admin' && (
              <NavLink to="/cart">
                Cart
                {count > 0 && (
                  <span className="badge" aria-label={`${count} items in cart`}>
                    {count}
                  </span>
                )}
              </NavLink>
            )}
            {user && <NavLink to="/account">Account</NavLink>}
            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin" end>
                  Dashboard
                </NavLink>
                <NavLink to="/admin/users">Users</NavLink>
              </>
            )}
          </nav>
          <div className="auth">
            {user ? (
              <>
                <Link className="muted small email" to="/account">
                  {user.email}
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost" to="/login">
                  Sign in
                </Link>
                <Link className="btn btn-primary" to="/register">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
        <CategoryBar />
      </header>
      <main className="container">
        <Outlet />
      </main>
      <footer className="container muted small">Storefront · React + NestJS</footer>
    </>
  );
}
