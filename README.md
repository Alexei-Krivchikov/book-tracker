# Book Tracker

Search for books and keep a personal reading library.

[Архитектура Book Tracker](docs/architecture.md)

[Web app](https://book-tracker-ten-swart.vercel.app) · [API docs](https://book-tracker-monorepo-api.onrender.com/api)

| Workspace | Stack | Local URL |
| --- | --- | --- |
| `apps/web` | Next.js | http://localhost:38470 |
| `apps/api` | NestJS, Prisma and PostgreSQL | http://localhost:38471 |

## Local setup

1. Use Node.js 24 and run `npm ci` from the repository root.
2. With PostgreSQL running, copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` and `JWT_SECRET`. Set `GOOGLE_API_KEY` to a Google Books API key for the primary catalog; keep it server-side and never expose it in the web app.
3. Copy `apps/web/.env.example` to `apps/web/.env.local`. Set `API_URL` to the NestJS origin when it differs from the local default.
4. Run `npm run db:migrate` and `npm run prisma:gen -w book-tracker-api`.
5. Run `npm run dev:api` and `npm run dev:web` in separate terminals.

Run `npm run build` to compile both workspaces. Run `npm run test:api` for the API unit tests.

On an empty database, create a user with `POST /auth/register` using an email and password. Then sign in through the web app. The API docs are available at [Swagger UI](http://localhost:38471/api).

## OpenAPI contracts

From the repository root, run `npm run openapi:generate` after changing an API contract. It updates [the OpenAPI document](apps/api/openapi.json) and [the web adapter types](apps/web/src/shared/api/openapi.generated.ts) together. The generator and the API's Swagger endpoint use the same document builder. Generation needs neither an API server nor a database connection.

Run `npm run openapi:check` to verify both committed artifacts before pushing. The check reports differences without rewriting the files.

## Web unit and component tests

Run `npm run test:web` from the repository root for one Vitest run. In CI, run `npm ci` and then the same command. React Testing Library tests exercise public web module interfaces with jsdom. The test run does not start Next.js, NestJS or PostgreSQL.

## Browser test

1. Start Docker and make sure the existing `book-db` container publishes container port 5432 and has `POSTGRES_PASSWORD` configured.
2. Install Chromium once with `npx playwright install chromium`.
3. Run `npm run test:e2e` from the repository root. The two Next.js instances use ports 4310 and 4315, the API uses 4311, and loopback port 4312 reserves the run.

Playwright starts the web app and the API. It creates a separate database in `book-db`, applies the migrations, and drops that database during teardown. If `book-db` is stopped and its published port is occupied, setup exits before starting it. If the test starts the container, it stops it during teardown.

The library scenario signs in through the web form, searches with a fixed Google Books response, and verifies that the saved book keeps its status and rating after reloading the library. The fallback scenario receives a `429` from Google Books, gets «Дюна» from Open Library, adds it to the library, and verifies that it is still present after reloading the library. Search-state scenarios cover an empty Google Books result, loading while waiting for the fallback, a failed search followed by a successful retry or a new query, and URL-encoding of special characters.

## Deployment

1. Create a Neon database and use its connection string for `DATABASE_URL`.
2. Import `render.yaml` as a Render Blueprint. Set `DATABASE_URL` and set `UI_URL` to the exact Vercel site origin. Add `GOOGLE_API_KEY` in the Render service environment as a secret with the Google Books API key; it is used only by the API and must not be added to Vercel or exposed to the browser. Render generates `JWT_SECRET`. The build applies the Prisma migrations after compiling the API.
3. Deploy the compatible NestJS release and apply the web-session migration before deploying Next.js. Verify `GET /health`, the existing JWT sign-in with the old web release, and the new session route on Render.
4. Import this repository into Vercel using the Next.js preset, `apps/web` as the root directory, and Node.js 24. Allow access outside the root directory for the root lockfile. Configure the Render origin as the server-side `API_URL`. If a reverse proxy rewrites the host, configure the exact public HTTPS origin as `WEB_ORIGIN`.
5. Deploy the new web release. Readers with a legacy Auth.js session sign in once with their existing accounts. Verify that a saved book is still present after signing in and reloading the library.
