# Storefront (React frontend)

Vite + React + TypeScript client for the NestJS API in the parent folder.

## Run it

1. Start the API (from the repo root). It needs a `.env` with `URI`, `JWT_SECRET`, `EMAIL`, `PASSWORD`:

   ```bash
   npm run start:dev      # http://localhost:8000
   ```

2. Start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev            # http://localhost:5173
   ```

Set `VITE_API_URL` (see `.env.example`) if the API isn't on `http://localhost:8000`.
The API only allows browser requests from `http://localhost:5173` by default; set
`CORS_ORIGIN` (comma-separated) on the API to allow other origins.

## What's in it

| Route | Page |
|---|---|
| `/` | Product list: search, category filter, sort, pagination (URL-driven) |
| `/product/:id` | Gallery, colour, quantity, add to cart |
| `/cart` | Quantities, remove, coupon, totals, clear (signed-in customers) |
| `/login`, `/register` | Auth; the JWT is kept in `localStorage` and decoded for the role |

## Notes

- Sign-up calls `POST /auth/signUp` and then signs in with the same credentials.
- Only accounts with the `user` role have a cart on the API; admin accounts see a notice.
- There is no checkout: the API has no orders endpoint yet.
- There is no admin UI yet (product/category/coupon management).
