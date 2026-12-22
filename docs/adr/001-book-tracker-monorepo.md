# One repository for Book Tracker

The web app lives at `apps/web` and the API lives at `apps/api`. Both Git histories are reachable from the monorepo's main branch.

Use npm workspaces with one root lockfile so development and deployment share the same dependency tree. Deploy the web app to Vercel and the API to Render. Apply the existing Prisma migrations to a new Neon database before opening the deployment to users.

A clean checkout must build both applications. The new database must support signing in and saving and retrieving a book from the signed-in user's library.
