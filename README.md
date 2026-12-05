# Library Management System

Library catalog and lending app with a React client and NestJS API.

## Features

- Browse, search, filter, and paginate the book catalog.
- Register and sign in as a patron; librarian-only endpoints are role-guarded.
- Maintain a reading list and request books.
- Manage library spaces and bookings.
- Track borrowing and calculate overdue fines.

## Tech stack

- Client: React, Vite, React Router
- API: NestJS, TypeScript, Passport/JWT
- Data access: Prisma ORM with PostgreSQL for deployment
- Hosting: Vercel (static client and serverless API); Neon or another hosted PostgreSQL provider

## Screenshots

Add current screenshots to `docs/screenshots/` and embed them here before submission.

## Live deployment

- Client: pending deployment
- API: pending deployment (`/api`)
- Deployment instructions: [DEPLOYMENT.md](./DEPLOYMENT.md)

## Getting started

Use a PostgreSQL database for local development. From the repository root,
install both sets of dependencies and configure the database connection:

```powershell
npm ci
npm --prefix client ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `DATABASE_URL` in `.env` to a PostgreSQL connection string and replace
`JWT_SECRET` with a long random value. Keep an existing `.env`; do not overwrite
it with the example. Then generate the Prisma client, apply the PostgreSQL
migration, and optionally seed development data:

```powershell
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run start:dev
```

The client runs separately in another terminal:

```powershell
npm run client:dev
```

The API listens on port `3000` by default (or the value of `PORT`). The Prisma
schema and seed script live in `prisma/`. PostgreSQL migrations are in
`prisma/migrations-postgresql/`; the earlier SQLite migrations remain in
`prisma/migrations/` for reference and are not used by the PostgreSQL setup.
The seed script is idempotent and inserts sample users with a shared
development password, so do not seed a public production database without
changing those credentials.

## Schema Decisions

### Why `Book` references `Genre` instead of embedding it

A `Book` stores a `genreId` foreign key with a `@relation` to a separate `Genre` table, rather than copying the genre's name (or the whole genre object) into every book row. The reasons:

1. **A genre is shared, not owned.** Many books belong to the same genre, and a genre exists independently of any one book. Embedding is a good fit for data that belongs to a single parent and is always read with it. Genre is the opposite: it is a shared entity.
2. **One source of truth.** Renaming "Science Fiction" to "Sci-Fi", or fixing a typo, is a single-row update. With an embedded copy, every book would need updating, and any missed row would leave the catalog inconsistent (for example "Sci-Fi" and "Science Fiction" as separate genres).
3. **Referential integrity.** PostgreSQL enforces the foreign key, so a book can never point at a genre that doesn't exist. The relation uses `onDelete: Restrict`, so a genre that still has books cannot be deleted by accident.
4. **Efficient queries.** "All books in a genre" is an indexed lookup on `Book.genreId` (`@@index([genreId])`), and "list all genres" is a small table scan instead of a distinct query over every book.
5. **Room to grow.** Because `Genre` is its own table, it can carry its own fields (here, a `description`) and gain more later, such as a cover image or a parent genre, without touching `Book`.

**Trade-off:** reading a book together with its genre needs a join, written in Prisma as `include: { genre: true }`. For a catalog this size that cost is negligible compared to the consistency benefit.

### Other decisions

- **`Role` enum (`PATRON`, `LIBRARIAN`)** on `User`, defaulting to `PATRON`. An enum restricts the column to valid values at the database level and makes role checks type-safe in TypeScript.
- **`Book.isbn` is unique.** It prevents duplicate catalog entries and is used as the natural key for idempotent seeding.
- **`copiesAvailable` has a default of 1** so a newly added book is always borrowable.
- **`Review` (stretch)** links a `User` to a `Book` and carries its own fields (`rating`, `comment`). `@@unique([bookId, userId])` allows one review per user per book. Deleting a book or user cascades to their reviews.
- **Integer auto-increment IDs** keep the schema simple for this project. UUIDs would be a better choice if IDs were exposed publicly or generated across services.

## Prisma vs. a document database

Modeling this in Prisma felt different from a document database in one key way: the relationship is part of the schema, not a convention. In MongoDB I would have been tempted to embed the genre inside each book document, or to store a genre ID as a plain field that nothing checks. In Prisma I had to declare the relation explicitly, and PostgreSQL then enforced it with a real foreign key. A bad `genreId` is rejected, genres can't be deleted out from under their books, and the schema changes through migrations rather than by writing documents in a new shape.
