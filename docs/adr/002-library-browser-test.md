# Test the library in Chromium against a temporary database

Use Playwright Test to cover signing in, finding and saving a book, updating its
status and rating, and seeing both values after reloading the library. Run the
real web app and API so the browser assertions cover the full persistence path.
Return a fixed Google Books response to avoid depending on the external
catalog's availability and quota.

Give each run its own PostgreSQL database in the local `book-db` container and
apply the current Prisma migrations. Drop that database during teardown. Check
the PostgreSQL port before starting a stopped container and stop the container
after the run only if the test started it. This lets the test exercise database
writes while preserving the developer's library. Reserve a loopback port before
database setup so two local runs cannot start or stop the shared container at
the same time.

Keep Jest for the API so HTTP responses and service behavior can be exercised
without starting the browser or a database.

Run Vitest and React Testing Library for fast checks of web modules through
their public interfaces. These tests run in jsdom without the app servers,
external catalogs or PostgreSQL. Playwright covers navigation, layout and the
full persistence path.
