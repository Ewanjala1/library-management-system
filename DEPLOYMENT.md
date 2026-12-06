# Deployment

The repository is split into two independent deployable projects:

- **`backend/`** — NestJS + Prisma + PostgreSQL API (deploy on Render, Railway, Fly.io, or any Node.js host)
- **`frontend/`** — React + Vite SPA (deploy on Vercel, Netlify, or Cloudflare Pages)

## Current status

- Frontend (`frontend/`): ready for static hosting deployment
- Backend (`backend/`): ready for Node.js hosting with PostgreSQL
- Database: PostgreSQL

---

## 1. Provision a PostgreSQL Database

1. Create a managed PostgreSQL database (for example, Neon, Supabase, Render PostgreSQL, or Railway PostgreSQL).
2. Copy the connection string (`postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public`). Keep credentials private.
3. Apply the checked-in PostgreSQL migrations before serving traffic:

   ```powershell
   cd backend
   npm ci
   $env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
   npm run prisma:migrate:deploy
   ```

   *(Optional for demo environments)* Seed sample catalog data:

   ```powershell
   npm run prisma:seed
   ```

   > Do not seed a public production database without changing the sample user passwords in `backend/prisma/seed.ts`.

---

## 2. Deploy the Backend (`backend/`)

On Render, Railway, or another Node.js host:

1. Connect the repository and set **Root Directory** to `backend`.
2. Set the build and start commands:
   - **Build Command**: `npm ci && npm run build` *(runs `prisma generate && nest build`)*
   - **Start Command**: `npm run start:migrate` *(runs `prisma migrate deploy && node dist/src/main.js`)* or `npm run start:prod`
3. Configure environment variables:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string |
   | `JWT_SECRET` | Long, unique random secret (never reuse the example value) |
   | `PORT` | Provided automatically by the host (defaults to `3000`) |
   | `CORS_ORIGIN` | Deployed frontend origin, e.g. `https://your-app.vercel.app` (supports comma-separated origins) |

4. Smoke-test `GET https://your-api-url/` and `GET https://your-api-url/books`.

---

## 3. Deploy the Frontend (`frontend/`)

On Vercel or Netlify:

1. Import the repository and set **Root Directory** to `frontend`.
2. Build settings (auto-detected for Vite):
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add environment variable:

   | Name | Value |
   | --- | --- |
   | `VITE_API_URL` | Your deployed backend URL (e.g. `https://your-api.onrender.com`, no trailing slash) |

4. SPA routing is pre-configured via `frontend/vercel.json` (Vercel) and `frontend/public/_redirects` (Netlify), so refreshing routes like `/books/1`, `/login`, or `/spaces` works directly.
5. Smoke-test browsing `/`, searching, logging in, reading list merging, borrow requests, and space bookings.
