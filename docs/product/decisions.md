# Product decisions

A dated log of the product decisions that had real options: what was considered, what was picked, why, and what would reopen it. Read it before reopening a decision, before choosing between options an earlier decision already weighed, and when a default choice is reopened. The proposal artifact (`docs/product/proposal.html`) holds the evidence behind these picks.

Newest first, one entry per decision. An entry is a receipt: a later reversal is a new entry that names the one it replaces.

## 2026-12-22 — language URLs: symmetric `/ru/...` and `/en/...` prefixes (replaces the cookie-locale pick)

- **Options considered:** cookie locale with no URL prefixes (`NEXT_LOCALE`); RU at root + EN under `/en`; symmetric path prefixes `/ru/...` and `/en/...`; subdomains (`ru.`/`en.`) or `?lang=` query.
- **Picked:** symmetric path prefixes `/ru/...` and `/en/...`, with `/` temporarily redirecting to `/ru`; no auto-redirect by `Accept-Language`; reciprocal `hreflang` (`ru`, `en`, `x-default` → `/ru`), self-canonical per page, both locales in `sitemap.xml`; private app routes (books, library) behind auth and `noindex`. By the owner: «так и запишем» — after the question «сейчас нет никакой аудитории блин, если делать с нуля то как лучше?». Replaces the earlier 2026-12-22 pick «full bilingual product with cookie locale».
- **Why:** there is no existing audience or external links to preserve, so the clean-slate SEO-correct scheme is cheaper now than later. Separate URLs per language let crawlers index both versions; symmetry has no privileged default language and makes future locales (`/de/...`) trivial. Cookie-only and query-param approaches hide the second language from crawlers or create duplicates.
- **Reopen when:** the product gets real users on an existing URL scheme and mass 301 redirects become costly; or a third locale requires a different strategy (e.g., subdomains).

## 2026-12-22 — language: bilingual RU + EN product (replaces the earlier language pick)

- **Options considered:** RU only; RU product + short English summary in README (the earlier pick); fully English product; or full bilingual RU/EN product with a language switch across landing, demo, auth and app UI.
- **Picked:** full bilingual RU/EN product with a language switch (default RU; landing, demo, login, search, library, metadata and validation/error strings in both; README gets a full English section) — by the owner: «надо мулььтиязычным сделать RU EN». This replaces the earlier 2026-12-22 pick «Russian product plus English summary in README».
- **Why:** the owner wants the product itself to be multilingual, not only the README; for hiring this also demonstrates frontend i18n work (cookie locale, typed dictionaries, SSR-correct language, no missing keys). English-speaking recruiters and remote teams can evaluate the product in their language.
- **Reopen when:** only Russian vacancies are targeted for a long stretch (could drop EN); or English pages need their own indexable URLs for SEO (migrate to `/en/...` route prefixes in a new decision).

## 2026-12-22 — themes: two palettes, light and dark

- **Options considered:** one light “paper library” palette (the agent's assumption from the proposal prototype); two palettes (light + dark) with a theme switch; CSS-only system-driven palette without a switch.
- **Picked:** two themes — the light «бумажная библиотека» direction and a dark variant; theme is rendered server-side from a first-party cookie, an unset visitor follows the device palette, and one switch in the public header and app bar flips and persists the choice — by the owner: «хочется две темы».
- **Why:** the owner wants both themes; a dark theme is a visible quality signal for a developer showcase and a real comfort feature for readers. Both palettes are token sets in the design kit with contrast checks, screenshots and visual checks in both.
- **Reopen when:** maintaining two palettes blocks Phase 1–2, or the owner chooses to simplify to one theme.

## 2026-12-22 — launch direction: showcase product for hiring

- **Options considered:** A — showcase product for hiring (Phase 0–2 ≈ 95–150 agent-builder hours, no new runtime services); B — full SaaS competitor for readers (≈ 350–600 h, plus payments, analytics, support, legal); C — minimum polish before applications (≈ 18–28 h).
- **Picked:** A — by the owner: «Мои решения по Book Tracker: D1=A, D2=C, D3=B, D4=A».
- **Why:** the owner's goal is to show HR and hiring tech leads a strong solo-fullstack product; competing feature-for-feature with free market leaders (Goodreads, StoryGraph, LiveLib, Bookmory, Hardcover) is a long, expensive game that dilutes that goal. A live demo without sign-up plus a readable engineering story is the shortest path to being seen as a fullstack developer.
- **Reopen when:** after Phase 0, 10–15 targeted applications show no visits to the demo/README and rejections cite missing commercial experience (H4); or the owner decides to build a real user-facing SaaS.

## 2026-12-22 — demo mode: read-only fixtures first, real demo account later

- **Options considered:** A — read-only sample data on the frontend only (6–10 h, no new services); B — real demo account through the API with auto-reset (14–22 h, needs reset/abuse protection); C — A in Phase 0, then B in Phase 1 (20–30 h total).
- **Picked:** C — by the owner: «D2=C».
- **Why:** the first visit must never depend on a sleeping free-tier API or write access. Fixture-backed `/demo` gives a guaranteed fast first impression; an interactive API-backed demo account is added in Phase 1 once the API path is stable.
- **Reopen when:** H5 shows most HR/tech-lead visitors try to add or change books and leave because the demo is read-only; or cold starts persist after D4 handling.

## 2026-12-22 — language and hiring market: Russian product plus English summary

- **Options considered:** A — Russian only (0–2 h); B — Russian UI/landing plus a short English summary and case study in README (3–5 h); C — fully English UI, landing and README (10–16 h).
- **Picked:** B — by the owner: «D3=B».
- **Why:** the interface and product copy stay Russian for Russian-speaking users; a 10–15 line English summary and case-study pointer in README keeps remote and international teams able to evaluate the project without rewriting the product.
- **Reopen when:** the owner targets only Russian vacancies (downgrade to A), or applies mainly to English-speaking companies and needs an English landing/UI (upgrade to C).

## 2026-12-22 — API cold start: fixture demo plus external warm-up

- **Options considered:** A — demo on the frontend plus an external health warm-up ping (2–4 h, $0); B — paid always-on API instance (1–2 h, monthly host cost); C — migrate the API to serverless/another host (8–14 h, $0–unknown).
- **Picked:** A — by the owner: «D4=A».
- **Why:** the landing and demo will not call the API, so the first impression is independent of Render's free-tier sleep. A warm-up keeps the login flow usable at zero cost; the paid instance stays a one-step upgrade if interviews start or 503 repeats.
- **Reopen when:** the login flow is actually needed during active interviews or warm-up proves unreliable (move to B); or Render limits/cost make migration worthwhile (move to C).
