# Deployment

## Current status

Vercel deployment configuration is prepared, but no Vercel project has been
linked or deployed from this environment. Add the live URLs here after the
first successful deployment.

- Client: pending
- API: pending
- Database: PostgreSQL required (for example, Neon)

The repository layout is a Vite client in `client/` and a NestJS API in `src/`.
The Vercel serverless entry point is `api/[...path].ts`; there is no separate
`api/` application directory.

## Prerequisites

- A Vercel account with this GitHub repository connected.
- A PostgreSQL database and its connection URL.
- A long, unique `JWT_SECRET`.

The previous local database was SQLite. SQLite files are not durable on
Vercel's serverless filesystem, so deployment uses PostgreSQL. The original
SQLite migrations are kept under `prisma/migrations/`; the PostgreSQL initial
migration is under `prisma/migrations-postgresql/`. Existing SQLite records are
not copied automatically; seed the new database or migrate the data separately
if it needs to be retained.

## Deploy to Vercel

1. Create a PostgreSQL database (for example, a Neon project) and copy its
   connection string. Keep credentials private.
2. In Vercel, import `Ewanjala1/library-management-system` as a new project.
   Keep the project root at the repository root; the checked-in `vercel.json`
   sets the client build output and serverless API function.
3. Add these environment variables in the Vercel project settings for
   **Production**, **Preview**, and **Development** as needed:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string for the target environment |
   | `JWT_SECRET` | Long, unique random secret (do not reuse the example value) |
   | `VITE_API_URL` | `/api` |

   `VITE_API_URL` is used at client build time. The API function shares the
   Vercel project domain and strips the `/api` prefix before passing requests
   to NestJS.
4. Apply the PostgreSQL migration to the database before using the app. With
   Node.js and dependencies installed locally, set `DATABASE_URL` to that
   database and run:

   ```powershell
   npm ci
   $env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
   npm run prisma:migrate:deploy
   ```

   Use the database provider's direct connection string if its pooled URL
   cannot run DDL migrations. Repeat for each separate database environment.
5. Trigger a Vercel deployment. The configured build installs root and client
   dependencies, generates Prisma Client, builds NestJS, and builds the Vite
   client. Check the deployment's build and function logs.
6. Smoke-test the home page and `GET /api/`, then test registration, login,
   catalog browsing, and one authenticated patron/librarian flow.
7. Record the deployed client and API URLs in the README and in the current
   status section above.

Do not run `prisma migrate dev` against production. The seed data includes
sample users with a shared development password; seed only a non-public demo
database, or change those credentials before doing so.

## Issues addressed in the deployment setup

- **Ephemeral SQLite storage:** Vercel functions do not provide durable local
  database files. The Prisma datasource and a PostgreSQL initial migration are
  configured for a managed PostgreSQL database while preserving the original
  SQLite migration files.
- **Single serverless API entry point:** `api/[...path].ts` initializes NestJS
  once per warm function instance and forwards all `/api/*` requests.
- **Client-side routes:** Vercel rewrites unknown static paths to the Vite
  `index.html`, so React Router routes can be refreshed directly.
- **Development JWT fallback:** the hard-coded fallback secret was removed.
  The API now requires `JWT_SECRET` at startup so a deployment cannot silently
  use a known signing key.

No live deployment issues have been observed yet because the project has not
been deployed from this environment. Add actual build/runtime errors and their
resolutions here as they occur.
