# Book Tracker

Search for books and keep a personal reading library.

[Web app](https://book-tracker-ten-swart.vercel.app) · [API docs](https://book-tracker-monorepo-api.onrender.com/api)

| Workspace | Stack | Local URL |
| --- | --- | --- |
| `apps/web` | Next.js and Auth.js | http://localhost:3000 |
| `apps/api` | NestJS, Prisma and PostgreSQL | http://localhost:3001 |

## Local setup

1. Use Node.js 24 and run `npm ci` from the repository root.
2. With PostgreSQL running, copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. Copy `apps/web/.env.example` to `apps/web/.env.local` and set `AUTH_SECRET`. Generate independent secrets for the two apps. For each value, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
4. Run `npm run db:migrate` and `npm run prisma:gen -w book-tracker-api`.
5. Run `npm run dev:api` and `npm run dev:web` in separate terminals.

Run `npm run build` to compile both workspaces. Run `npm run test:api` for the API unit tests.

On an empty database, create a user with `POST /auth/register` using an email and password. Then sign in through the web app. The API docs are available at [Swagger UI](http://localhost:3001/api).

## Deployment

1. Create a Neon database and use its connection string for `DATABASE_URL`.
2. Import `render.yaml` as a Render Blueprint. Set `DATABASE_URL` and set `UI_URL` to the exact Vercel site origin. Render generates `JWT_SECRET`. The build applies the Prisma migrations after compiling the API.
3. Import this repository into Vercel. Use the Next.js preset, `apps/web` as the root directory, and Node.js 24. Allow the build to access files outside the root directory so it can use the root lockfile. Set `NEXT_PUBLIC_API_URL` to the Render origin and generate `AUTH_SECRET` for the Vercel project.
4. Verify `GET /health` on Render. Register a user, sign in on Vercel and verify that a saved book is still present after reloading the library.
