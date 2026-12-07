# E-Commerce Platform (NestJS + React)

A full-stack e-commerce project: a **NestJS + MongoDB REST API** and a **React + TypeScript storefront**.

## Features

**Backend (NestJS)**
- JWT authentication: sign up, sign in, password reset by emailed code, and account activation by emailed code
- Role-based access control (admin and user)
- Resources: products, categories, sub-categories, brands, reviews, coupons and a shopping cart
- Product listing with server-side pagination (with `total` count), keyword search, filtering (e.g. `price[gte]=100`) and sorting
- Strict input validation (`class-validator`, whitelist and forbid unknown fields)
- Rating averages calculated from real reviews
- Seed script that loads sample categories, brands and products

**Frontend (React + Vite)**
- Product catalogue with a category bar, search, sorting and page navigation
- Product page with reviews, cart page, login and register pages
- Account page: edit name and activate the account with an emailed code
- Admin dashboard and users management
- Prices shown in SR (Saudi riyal)

## Tech stack

| Layer    | Tools                                                        |
| -------- | ------------------------------------------------------------ |
| Backend  | NestJS 11, TypeScript, MongoDB, Mongoose, JWT, bcryptjs, Nodemailer |
| Frontend | React 19, React Router, TypeScript, Vite                     |
| Testing  | Jest                                                         |

## Getting started

### 1. Backend

```bash
npm install
```

Create a `.env` file in the project root:

```env
URI=mongodb://localhost:27017/ecommerce   # your MongoDB connection string
JWT_SECRET=change-me                      # secret used to sign tokens
EMAIL=you@example.com                     # mail account used to send codes
PASSWORD=your-mail-app-password
# CORS_ORIGIN=http://localhost:5173       # optional, comma-separated list
# DNS_SERVERS=8.8.8.8,1.1.1.1            # optional, if your router refuses Atlas SRV lookups
```

Run the API (http://localhost:8000):

```bash
npm run start:dev
```

Optionally load sample data (safe to run more than once):

```bash
npm run seed
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

## Scripts

| Command               | What it does                          |
| --------------------- | ------------------------------------- |
| `npm run start:dev`   | Run the API in watch mode             |
| `npm run build`       | Compile the API                       |
| `npm run seed`        | Seed categories, brands and products  |
| `npm test`            | Run unit tests                        |
| `npm run test:e2e`    | Run end-to-end tests                  |
| `npm run lint`        | Lint and fix                          |

## API overview

| Area         | Routes                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Auth         | `POST /auth/signUp`, `/auth/signIn`, `/auth/resetPassword`, `/auth/verifyCode`, `/auth/change-password`, `/auth/activation/send`, `/auth/activation/verify` |
| Products     | `/v1/product` (create, list, get, update, delete)                      |
| Categories   | `/v1/category`, `/v1/sub-category`, `/v1/brand`                        |
| Reviews      | `/v1/review`                                                           |
| Cart         | `/v1/cart`, `/v1/cart/coupon`, `/v1/cart/admin`, `/v1/coupon`          |
| Users        | `/user` (admin), `/v1/userMe` (current user)                           |

Sign-in allows 10 attempts per 15 minutes and sign-up 5 per hour from one IP address; after that the API answers `429`.

Example: `GET /v1/product?keyword=phone&page=2&limit=12&sort=desc&price[gte]=100`

## Project structure

```
src/        NestJS API (one folder per module)
frontend/   React storefront (Vite)
test/       End-to-end tests
```

## Author

Alwaleed Alkhateeb, backend developer (NestJS, Node.js, TypeScript, MongoDB).
