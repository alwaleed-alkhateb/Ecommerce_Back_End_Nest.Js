import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Review } from '../api/types';
import { useAuth } from '../context/AuthContext';

function Stars({ value }: { value: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(value)}
      {'☆'.repeat(5 - value)}
    </span>
  );
}

interface Props {
  productId: string;
  /** Called after a review is added, changed or removed so the product's average can refresh. */
  onChange: () => void;
}

export default function Reviews({ productId, onChange }: Props) {
  const { user } = useAuth();
  const location = useLocation();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0); // bump to reload the list

  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .reviews(productId, controller.signal)
      .then((res) => {
        setReviews(res.data);
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(e));
        setStatus('error');
      });
    return () => controller.abort();
  }, [productId, version]);

  const isCustomer = user?.role === 'user';
  const isAdmin = user?.role === 'admin';
  const mine = user ? reviews.find((r) => r.user?._id === user.id) : undefined;
  const showForm = isCustomer && (!mine || editing);

  function reload() {
    setVersion((v) => v + 1);
    onChange();
  }

  function startEditing(review: Review) {
    setRating(review.ratings);
    setText(review.review ?? '');
    setError('');
    setEditing(true);
  }

  function stopEditing() {
    setEditing(false);
    setRating(0);
    setText('');
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (rating < 1) return;
    setBusy(true);
    setError('');
    try {
      if (mine) await api.updateReview(mine._id, rating, text.trim());
      else await api.createReview(productId, rating, text.trim());
      stopEditing();
      reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(review: Review) {
    if (!window.confirm('Delete this review?')) return;
    setBusy(true);
    setError('');
    try {
      await api.deleteReview(review._id);
      if (review._id === mine?._id) stopEditing();
      reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>

      {!user && (
        <p className="muted">
          <Link to="/login" state={{ from: location.pathname }}>
            Sign in
          </Link>{' '}
          to write a review.
        </p>
      )}

      {showForm && (
        <form className="review-form" onSubmit={submit}>
          <h3>{mine ? 'Edit your review' : 'Write a review'}</h3>
          <div className="field">
            <span id="rating-label">Your rating</span>
            <div className="star-input" role="radiogroup" aria-labelledby="rating-label">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  className={n <= rating ? 'on' : ''}
                  onClick={() => setRating(n)}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div className="field stack">
            <label htmlFor="review-text">Your review (optional)</label>
            <textarea
              id="review-text"
              rows={3}
              maxLength={500}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <span className="muted small">{text.length}/500</span>
          </div>
          {error && (
            <p className="alert error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button type="submit" className="btn btn-primary" disabled={busy || rating < 1}>
              {busy ? 'Saving…' : mine ? 'Save changes' : 'Submit review'}
            </button>
            {mine && (
              <button type="button" className="btn" disabled={busy} onClick={stopEditing}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {isAdmin && (
        <p className="muted small">You're signed in as an admin: you can remove reviews.</p>
      )}
      {!showForm && error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}

      {status === 'loading' && (
        <p className="muted" role="status">
          Loading reviews…
        </p>
      )}
      {status === 'error' && (
        <p className="alert error" role="alert">
          {loadError}
        </p>
      )}
      {status === 'ready' && reviews.length === 0 && (
        <p className="muted">No reviews yet. Be the first to review this product.</p>
      )}

      {status === 'ready' && reviews.length > 0 && (
        <ul className="review-list">
          {reviews.map((review) => {
            const own = review._id === mine?._id;
            return (
              <li key={review._id} className="review">
                <div className="review-head">
                  <Stars value={review.ratings} />
                  <strong>{review.user?.name ?? 'Former customer'}</strong>
                  {own && <span className="tag">You</span>}
                  <time className="muted small" dateTime={review.createdAt}>
                    {new Date(review.createdAt).toLocaleDateString()}
                  </time>
                </div>
                {review.review && <p>{review.review}</p>}
                {(own || isAdmin) && (
                  <div className="actions">
                    {own && !editing && (
                      <button
                        type="button"
                        className="link-btn"
                        disabled={busy}
                        onClick={() => startEditing(review)}
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="link-btn"
                      disabled={busy}
                      onClick={() => remove(review)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
