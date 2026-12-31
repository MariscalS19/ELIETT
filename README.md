# Full-Stack E-Commerce Platform

A full-stack commerce application with a public product storefront and an administration interface for managing products, variants, images, and inventory.

## Technical profile

- **Application architecture:** Next.js App Router with separate storefront and admin route groups.
- **Data modeling:** MySQL relational schema managed with Drizzle ORM. Products, variants, and images use typed relations and foreign keys.
- **Validation and type safety:** Zod schemas derived from the Drizzle schema with `drizzle-zod`; server actions validate input before persistence. UI form state remains separate from database row types.
- **Image handling:** Multipart parsing, temporary blob-to-file association, and persistence are separate steps. Image files are stored on the filesystem while the database stores their URLs and display order. The storage location is configured through the environment. (The storage choice was selected for resources optimization.)
- **Authentication:** Password verification with Argon2 and signed session tokens with `jose`; the Next.js proxy checks access to admin routes.
- **Data consistency:** Server actions centralize product mutations and revalidate relevant cached data after writes.

## Stack

- Next.js 16, React 19, TypeScript
- MySQL, `mysql2`, Drizzle ORM
- Zod, `drizzle-zod`
- `jose`, `hash-wasm`
- CSS Modules

## Engineering areas demonstrated

- Full-stack feature delivery across storefront, admin UI, server actions, and database.
- Relational data modeling and schema-derived TypeScript types.
- Runtime validation at server boundaries.
- Multipart file processing and configurable filesystem storage.
- Session-based authentication and route protection.
- Cache invalidation after data mutations.

## Local development

The project uses pnpm. Configure the database, session secret, and image storage path in a local environment file based on `.env.example`. A MySQL database with the application schema is required.

```bash
pnpm install
pnpm dev
```

Create and verify a production build with:

```bash
pnpm build
```
