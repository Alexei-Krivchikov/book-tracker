# Book Tracker

- `apps/web` contains the Next.js app. `apps/api` contains the NestJS API and Prisma migrations.
- Use npm from the repository root. Keep the root lockfile in sync with both workspaces.

## Git

- Write commit messages in Conventional Commits format: `<type>(<optional scope>): <summary>`, e.g. `feat(web): ...`, `fix(api): ...`, `test(e2e): ...`, `docs: ...`. Use standard types (`feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `build`, `ci`, `perf`, `style`, `revert`), mark breaking changes with `!` and `BREAKING CHANGE:`, and reference the issue number where relevant.
- Create a dedicated branch from `main` for every issue before changing anything: do not commit or push issue work directly to `main`, and do not mix issues in one branch. Name branches `<issue-number>-<short-slug>` (e.g. `2-library-e2e-api-tests`).

## Agent skills

### Issue tracker

Work is tracked in GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the standard triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single domain glossary and root-level ADRs. See `docs/agents/domain.md`.
