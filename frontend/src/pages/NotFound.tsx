import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <p className="muted">That page doesn't exist.</p>
      <Link className="btn btn-primary" to="/">
        Back to products
      </Link>
    </div>
  );
}
