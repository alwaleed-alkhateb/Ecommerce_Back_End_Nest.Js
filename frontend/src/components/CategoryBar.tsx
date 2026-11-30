import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/client';
import type { Category } from '../api/types';

// Simple 24x24 line icons, picked by a keyword in the category name.
const PATHS: Record<string, ReactNode> = {
  clothes: (
    <path d="M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0Z" />
  ),
  electronics: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  home: (
    <>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  sports: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  dress: <path d="M9 2h6l-1 6 4 14H6l4-14Z" />,
  box: (
    <>
      <path d="m12 2 9 5v10l-9 5-9-5V7Z" />
      <path d="m3 7 9 5 9-5M12 12v10" />
    </>
  ),
  perfume: (
    <>
      <rect x="6" y="10" width="12" height="12" rx="2" />
      <path d="M10 10V7h4v3M9 7V4h6v3M10 16h4" />
    </>
  ),
  generic: (
    <>
      <path d="M3 12V4h8l10 10-8 8Z" />
      <circle cx="7.5" cy="8.5" r="1" />
    </>
  ),
  all: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
};

function iconKey(name: string): string {
  const n = name.toLowerCase();
  if (/perfume|fragrance/.test(n)) return 'perfume';
  if (/box/.test(n)) return 'box';
  if (/women|woman|dress/.test(n)) return 'dress';
  if (/cloth|apparel|fashion|wear|men/.test(n)) return 'clothes';
  if (/electro|phone|laptop|audio|tech/.test(n)) return 'electronics';
  if (/home|kitchen|furnitur/.test(n)) return 'home';
  if (/sport|fitness|outdoor/.test(n)) return 'sports';
  return 'generic';
}

function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/** Icon strip under the navbar: one entry per category, linking to the filtered shop. */
export default function CategoryBar() {
  const [categories, setCategories] = useState<Category[]>([]);
  const location = useLocation();
  const active = new URLSearchParams(location.search).get('category') ?? '';
  const onShop = location.pathname === '/';

  useEffect(() => {
    const controller = new AbortController();
    api
      .categories(controller.signal)
      .then((res) => setCategories(res.data))
      .catch(() => {
        /* the strip is optional; the shop works without it */
      });
    return () => controller.abort();
  }, []);

  if (categories.length === 0) return null;

  const entry = (key: string, label: string, to: string, current: boolean) => (
    <li key={key}>
      <Link
        to={to}
        className={`cat ${current ? 'active' : ''}`}
        aria-current={current ? 'page' : undefined}
      >
        <Icon name={key === 'all' ? 'all' : iconKey(label)} />
        <span>{label}</span>
      </Link>
    </li>
  );

  return (
    <nav className="category-bar" aria-label="Categories">
      <ul className="container">
        {entry('all', 'All', '/', onShop && active === '')}
        {categories.map((c) =>
          entry(c._id, c.name, `/?category=${encodeURIComponent(c._id)}`, onShop && active === c._id),
        )}
      </ul>
    </nav>
  );
}
