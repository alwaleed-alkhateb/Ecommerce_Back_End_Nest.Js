import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api/client';
import type { AdminUser } from '../../api/types';

export default function AdminDashboard() {
  const [total, setTotal] = useState<number | null>(null);
  const [recent, setRecent] = useState<AdminUser[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .users({ page: 1, limit: 5 }, controller.signal)
      .then((res) => {
        setTotal(res.total ?? res.data.length);
        setRecent(res.data);
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <h1>Admin dashboard</h1>
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}

      <div className="stats">
        <div className="stat">
          <span className="muted small">Registered users</span>
          <strong className="stat-value">{total ?? '…'}</strong>
        </div>
        <Link className="stat stat-link" to="/admin/users">
          <span className="muted small">Manage</span>
          <strong className="stat-value">All users →</strong>
        </Link>
      </div>

      <h2>Newest users</h2>
      {recent.length === 0 && !error ? (
        <p className="muted">No users yet.</p>
      ) : (
        <ul className="plain-list">
          {recent.map((u) => (
            <li key={u._id}>
              <strong>{u.name}</strong> <span className="muted">{u.email}</span>{' '}
              <span className={`tag role-${u.Role}`}>{u.Role}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
