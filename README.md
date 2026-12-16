# ELIETT - E-Commerce & Admin Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.2.9-black?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MySQL](https://img.shields.io/badge/MySQL-Remote%20Pool-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Server%20Runtime-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-Unlicensed-lightgrey)](LICENSE)

ELIETT is a modular e-commerce and administration platform built with the Next.js App Router, designed to separate the storefront from the admin experience while keeping the stack lightweight, secure, and production-ready. The project focuses on a fast user experience, secure authentication, and a maintainable architecture that can scale across product, inventory, and operational workflows.

It solves a common problem in modern commerce systems: combining a public-facing shopping experience with an authenticated admin panel without creating a tangled codebase. ELIETT keeps those concerns isolated at the routing, layout, and middleware layers, which makes the application easier to evolve, debug, and deploy.

**Live Demo:** [https://eliett.com.mx](https://eliett.com.mx)

## Architecture & Key Technical Features

ELIETT uses route groups in the App Router to keep the storefront and the admin surface clearly separated. That structure gives each area its own layout, styles, and access rules without duplicating the whole app shell.

Authentication is intentionally lightweight: the admin login flow uses Argon2-WASM to verify the password hash and JWT to issue the session token. This approach keeps the authentication logic compatible with server environments while avoiding heavier auth dependencies for a single-admin workflow.

For data access, the backend uses a shared MySQL connection pool configured for a remote Hostinger database. Reusing the pool prevents connection churn, improves latency, and avoids exhausting remote database limits during local development or production traffic spikes.

The production image flow is optimized for payload reduction using WebP-oriented handling, helping keep page weight low and improving perceived performance on the storefront.

A custom proxy/middleware layer normalizes routes and protects the admin area from bypassed login access. It also keeps authenticated users away from the login page once a valid session is present.

## Project Structure

```text
.
├── app/
│   ├── (shop)/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── (admin)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── admin/dashboard/
│   │       └── page.tsx
│   ├── components/
│   │   ├── LoginForm/
│   │   ├── Navbar/
│   │   └── icons/
│   ├── fonts/
│   ├── fonts.ts
│   ├── globals.css
│   └── layout.tsx
├── backend/
│   ├── actions/
│   ├── db/
│   └── utils/
├── public/
├── proxy.ts
├── script.ts
└── types/
```

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Node.js
- Express-compatible backend patterns
- MySQL with `mysql2` connection pooling
- MongoDB-ready project boundaries for future growth
- TailwindCSS and CSS Modules
- Argon2-WASM for password hashing
- JWT with `jose` for session handling

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Access to the remote MySQL instance or a local equivalent

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

If your repository includes an `.env.example`, copy it to `.env.local` and fill in the values.

If you do not have an `.env.example` yet, create `.env.local` with the following variables:

```bash
DATABASE_URL="mysql://your-user:your-password@your-host:3306/your-database"
JWT_SECRET=your-long-jwt-secret
```

### 3. Initialize the local database

The seed creates the MySQL tables used by the app, adds three sample products with inventory and images, and creates the `eliett` admin user. It reads `DATABASE_URL` from `.env.local` or `.env`. Set a password for the admin before running it:

```powershell
$env:SEED_ADMIN_PASSWORD = "choose-a-local-admin-password"
pnpm db:seed
```

The seed is safe to rerun: it updates the sample products and admin password without removing other products or users. To intentionally remove all current products, product images, inventory, and users before recreating the sample data, run:

```powershell
pnpm db:seed -- --reset
```

This reset does not drop the tables. The seed references the bundled `/mainCover.webp` and `/loginCover.webp` files for sample product images.

### 4. Run the app locally

```bash
npm run dev
```

The application will start in development mode with the storefront and admin routes handled through the App Router. Sign in with username `eliett` and the password assigned to `SEED_ADMIN_PASSWORD`.

### 5. Build for production

```bash
npm run build
npm start
```

## Environment Variables

The application currently relies on the following variables:

- `DATABASE_URL`
- `JWT_SECRET`
- `SEED_ADMIN_PASSWORD` (only when running the database seed)

`DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `.env.example` are only used by Docker Compose to initialize the local MySQL container; keep them aligned with `DATABASE_URL`.

## Notes

- The admin section is protected at the proxy layer, so direct navigation to `/admin` requires a valid session token.
- The login flow is optimized for a single-admin or small-operator workflow where security and simplicity matter more than a full identity provider integration.
- The repository does not currently include a license file. Add one if you plan to formalize distribution terms for external contributors.