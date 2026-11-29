import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Category, Product } from '../api/types';
import ProductCard from '../components/ProductCard';

const PAGE_SIZE = 12;

type Params = Record<string, string | undefined>;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') === 'desc' ? 'desc' : 'asc';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [search, setSearch] = useState(q);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  // Merge changes into the URL so filters survive reloads and can be shared.
  function update(changes: Params, keepPage = false) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!keepPage) next.delete('page');
    setParams(next);
  }

  useEffect(() => setSearch(q), [q]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .categories(controller.signal)
      .then((res) => setCategories(res.data))
      .catch(() => {
        /* the filter is optional; the product list still works without it */
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    api
      .products(
        { keyword: q || undefined, category: category || undefined, sort, page, limit: PAGE_SIZE },
        controller.signal,
      )
      .then((res) => {
        setProducts(res.data);
        setTotal(res.total ?? res.data.length);
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(e));
        setStatus('error');
      });
    window.scrollTo({ top: 0 });
    return () => controller.abort();
  }, [q, category, sort, page]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    update({ q: search.trim() });
  }

  const filtered = Boolean(q || category);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasNext = page < pages;

  return (
    <>
      <h1>Products</h1>

      <form className="toolbar" onSubmit={onSearch} role="search">
        <label className="sr-only" htmlFor="search">
          Search products
        </label>
        <input
          id="search"
          type="search"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <label className="sr-only" htmlFor="sort">
          Sort by
        </label>
        <select id="sort" value={sort} onChange={(e) => update({ sort: e.target.value })}>
          <option value="asc">Name A–Z</option>
          <option value="desc">Name Z–A</option>
        </select>
      </form>

      {categories.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by category">
          <button
            type="button"
            className={`chip ${category === '' ? 'active' : ''}`}
            aria-pressed={category === ''}
            onClick={() => update({ category: undefined })}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              className={`chip ${category === c._id ? 'active' : ''}`}
              aria-pressed={category === c._id}
              onClick={() => update({ category: c._id })}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {status === 'loading' && <p className="muted" role="status">Loading products…</p>}
      {status === 'error' && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}

      {status === 'ready' && products.length === 0 && (
        <div className="empty">
          <p>
            {page > 1
              ? 'No more products.'
              : filtered
                ? 'No products match your filters.'
                : 'There are no products yet.'}
          </p>
          {page > 1 ? (
            <button type="button" className="btn" onClick={() => update({ page: String(page - 1) }, true)}>
              Previous page
            </button>
          ) : (
            filtered && (
              <button type="button" className="btn" onClick={() => update({ q: undefined, category: undefined })}>
                Clear filters
              </button>
            )
          )}
        </div>
      )}

      {status === 'ready' && products.length > 0 && (
        <>
          <ul className="grid">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </ul>
          <nav className="pager" aria-label="Pagination">
            <button
              type="button"
              className="btn"
              disabled={page <= 1}
              onClick={() => update({ page: String(page - 1) }, true)}
            >
              ← Previous
            </button>
            <span className="muted">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              className="btn"
              disabled={!hasNext}
              onClick={() => update({ page: String(page + 1) }, true)}
            >
              Next →
            </button>
          </nav>
        </>
      )}
    </>
  );
}
