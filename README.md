# Library Management System

Library catalog and lending app separated into independent `backend/` (NestJS + Prisma + PostgreSQL) and `frontend/` (React + Vite) directories for clean deployment.

## Project structure

```text
library-management-system/
├── backend/              # NestJS REST API, Prisma schema & PostgreSQL migrations
│   ├── prisma/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── frontend/             # React + Vite SPA
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── docs/                 # Postman collection & docs
├── DEPLOYMENT.md         # Step-by-step separate deployment guide
└── package.json          # Optional root convenience scripts
```

## Features

- Browse, search, filter, sort, and paginate the book catalog.
- Register and sign in with JWT authentication; librarian-only endpoints are role-guarded.
- Maintain a reading list (persisted in `localStorage` for guests and merged on login) and submit borrow requests.
- Manage library spaces and bookings with server-side conflict detection.
- Librarian dashboard pages for managing borrow requests (with automatic late fine calculation) and all space bookings.

## Tech stack

- **Frontend (`frontend/`)**: React, Vite, React Router
- **Backend (`backend/`)**: NestJS, TypeScript, Passport/JWT, Bcrypt, Throttler
- **Database**: Prisma ORM with PostgreSQL

## Getting started (local development)

### 1. Backend setup

```powershell
cd backend
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Update `backend/.env` with your local PostgreSQL connection string (`DATABASE_URL`) and a strong `JWT_SECRET`, then run:

```powershell
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run start:dev
```

The API listens on `http://localhost:3000` by default (or `PORT`).

### 2. Frontend setup

In a second terminal:

```powershell
cd frontend
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

The frontend dev server runs on `http://localhost:5173` and uses `VITE_API_URL` from `frontend/.env`.

### Convenience scripts from the repository root

- `npm run backend:dev` — start the NestJS API in watch mode
- `npm run frontend:dev` — start the Vite frontend dev server
- `npm run backend:test` — run backend unit tests
- `npm run build` — build both `backend/` and `frontend/`

For production hosting instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).
