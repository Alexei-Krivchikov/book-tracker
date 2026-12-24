# Book Tracker

[![CI](https://github.com/Alexei-Krivchikov/book-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Alexei-Krivchikov/book-tracker/actions/workflows/ci.yml)

**Личная библиотека для ваших книг.** Ищите книги, собирайте полку, отмечайте прочитанное, ставьте оценки и смотрите статистику чтения. Публичное демо открывается без регистрации и не зависит от API, а сам продукт двуязычный (RU/EN) и поддерживает светлую и тёмную темы.

[Открыть демо](https://book-tracker-ten-swart.vercel.app/ru/demo) · [English demo](https://book-tracker-ten-swart.vercel.app/en/demo) · [GitHub](https://github.com/Alexei-Krivchikov/book-tracker) · [Swagger](https://book-tracker-monorepo-api.onrender.com/api) · [Архитектура](docs/architecture.md) · [План](docs/product/plan.md) · [ADR](docs/adr/)

## Скриншоты

| | Лендинг | Демо-полка |
| --- | --- | --- |
| RU · светлая | ![Лендинг RU, светлая тема](docs/screenshots/landing-ru-light.png) | ![Демо-полка RU, светлая тема](docs/screenshots/demo-ru-light.png) |
| RU · тёмная | ![Лендинг RU, тёмная тема](docs/screenshots/landing-ru-dark.png) | ![Демо-полка RU, тёмная тема](docs/screenshots/demo-ru-dark.png) |
| EN · светлая | ![Лендинг EN, светлая тема](docs/screenshots/landing-en-light.png) | ![Демо-полка EN, светлая тема](docs/screenshots/demo-en-light.png) |
| EN · тёмная | ![Лендинг EN, тёмная тема](docs/screenshots/landing-en-dark.png) | ![Демо-полка EN, тёмная тема](docs/screenshots/demo-en-dark.png) |

## Что умеет

- **Публичная витрина.** `/ru` и `/en` — лендинги с описанием продукта, роли автора, стека и ссылками. `/ru/demo` и `/en/demo` — демо на образцовых данных: полка с фильтрами по статусу, поиск по образцовому каталогу, добавление «Дюны: Мессии» на полку, статистика чтения и раскрывающаяся карточка года.
- **Демо без API.** Поиск идёт с debounce 400 мс и имитацией ответа 300 мс, отменяет устаревшие ответы и показывает загрузку, пустую выдачу и ошибки без запросов к бэкенду. Состояние живёт в памяти браузера: смена языка и темы сохраняет экран, фильтр, запрос, результаты и добавленную книгу, а F5 сбрасывает демо. Выбранная тема при этом сохраняется.
- **Личное приложение.** Вход и регистрация, поиск книг через Google Books с резервным каталогом Open Library, личная библиотека со статусом чтения, оценкой, удалением и сохранением после перезагрузки.
- **Две темы и две локали.** Светлая «бумажная библиотека» и тёмная палитра; симметричные URL `/ru/...` и `/en/...`, `<html lang>`, self-canonical и `hreflang` с `x-default`, `sitemap.xml`, `robots.txt` и `noindex` на приватных страницах.
- **Проверки.** Jest для API, Vitest и React Testing Library для веб-модулей, Playwright для публичных сценариев и сквозных путей приложения, GitHub Actions на каждый push и pull request.

## Кейс: от проблемы к решениям

### 1. Поиск не должен зависеть от одного каталога

**Проблема.** Внешний каталог может вернуть `429`, пустую выдачу или недоступен целиком, а пользователь всё равно должен увидеть результат или понятную ошибку.

**Решение.** Модуль `Catalog` работает через интерфейс `BookCatalog` с двумя адаптерами: сначала Google Books, при ошибке — одна попытка через Open Library. Пустая выдача завершает поиск, двойной сбой возвращает HTTP 502 в формате Problem Details с машинным кодом и `requestId`. Контракт HTTP-адаптеров сверяется генерацией типов из OpenAPI и проверкой в CI. Сценарии Playwright покрывают резервный каталог, пустую выдачу, ожидание, ошибку и повтор запроса.

### 2. Монорепозиторий с независимым выпуском приложений

**Проблема.** Веб-приложение и API должны развиваться и деплоиться отдельно, но разделять типы, контракты и общие проверки.

**Решение.** `apps/web` (Next.js) и `apps/api` (NestJS, Prisma, PostgreSQL) живут в одном npm-монорепозитории с общим `package-lock.json`. Код организован вокруг модулей: у каждого своя модель, UI и тесты, а ESLint запрещает импорт внутренних файлов чужого модуля и циклы зависимостей. Публичное демо — отдельный модуль с образцовой моделью в памяти, поэтому витрина работает при выключенном API. Решения зафиксированы в [архитектуре](docs/architecture.md) и [ADR 001, 006–008](docs/adr/).

### 3. Авторизация и сохранение личной библиотеки

**Проблема.** Книги, статусы и оценки должны принадлежать конкретному читателю и переживать перезагрузку, а ошибки записи не должны молча терять данные.

**Решение.** Auth.js ведёт сессию, запросы к NestJS авторизуются JWT; владелец записи берётся из проверенного токена. Уникальность пары `userId + externalId` закреплена в PostgreSQL, чужие записи возвращают 404. После добавления или удаления обновляются все сохранённые выдачи текущего читателя по `externalId`, а при ошибке сохраняется подтверждённое состояние и показывается повтор. Сквозные сценарии Playwright проверяют добавление, статус, оценку, удаление, повтор и сохранение после F5 через реальные web, NestJS и отдельную базу данных.

### 4. Playwright как приёмочный контур

**Проблема.** Быстрые unit-тесты не ловят сломанные маршруты, темы, локали и реальные сетевые сценарии.

**Решение.** Три уровня проверок: Jest для модулей API, Vitest и React Testing Library для веб-моделей и компонентов, Playwright для браузера. Публичные сценарии блокируют все запросы к API и падают, если витрина хотя бы раз обратилась к бэкенду; они проверяют обе локали, светлую и тёмную темы, 390 и 1280 px, уменьшенное движение, смену языка во время поиска и стабильность раскладки. Сквозные сценарии библиотеки и резервного каталога поднимают web, API и отдельную тестовую базу в контейнере `book-db`.

### 5. Витрина для найма, а не просто CRUD

**Проблема.** Рекрутеру и тимлиду нужно за минуту понять продукт и инженерный уровень автора.

**Решение.** Публичный лендинг и демо без регистрации, две темы, двуязычный интерфейс, собственные CSS/SVG-обложки без внешних картинок, честная пометка «Демо · образцовые данные», документация решений и плана, а также измеримые проверки в CI.

## Стек

| Слой | Технологии |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Auth.js, TanStack Query, Tailwind CSS и CSS-модули, lucide-react |
| API | NestJS 11, Prisma 7, PostgreSQL, JWT, Swagger/OpenAPI |
| Тесты | Jest, Supertest, Vitest, React Testing Library, Playwright |
| Инфраструктура | GitHub Actions, Vercel, Render, Neon |

## Локальный запуск

1. Используйте Node.js 24 и выполните `npm ci` из корня репозитория.
2. Запустите PostgreSQL. Скопируйте `apps/api/.env.example` в `apps/api/.env` и задайте `DATABASE_URL` и `JWT_SECRET`. Для основного каталога Google Books задайте `GOOGLE_API_KEY`; ключ остаётся на сервере и не попадает в web.
3. Скопируйте `apps/web/.env.example` в `apps/web/.env.local` и задайте `AUTH_SECRET`. Для каждого секрета сгенерируйте своё значение: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
4. Выполните `npm run db:migrate` и `npm run prisma:gen -w book-tracker-api`.
5. Запустите `npm run dev:api` и `npm run dev:web` в отдельных терминалах.

| Workspace | Local URL |
| --- | --- |
| `apps/web` | http://localhost:38470 |
| `apps/api` | http://localhost:38471 |

На пустой базе создайте пользователя через `POST /auth/register` с email и паролем, затем войдите через веб-приложение. Документация API доступна в [Swagger UI](http://localhost:38471/api).

## Контракты OpenAPI

После изменения HTTP-контракта выполните `npm run openapi:generate` из корня: команда обновит [документ OpenAPI](apps/api/openapi.json) и [типы веб-адаптера](apps/web/src/shared/api/openapi.generated.ts). Генератор и Swagger используют одну сборку документа и не требуют запущенного API или базы данных. Команда `npm run openapi:check` проверяет артефакты без перезаписи и запускается в CI.

## Тесты

Из корня проекта:

```sh
npm run lint:web       # ESLint, границы модулей и циклы импортов
npm run build          # сборка web и API
npm run test:api       # unit-тесты NestJS (Jest)
npm run test:web       # Vitest и React Testing Library
npm run test:showcase  # публичные Playwright-сценарии без API и БД
npm run test:e2e       # сквозные Playwright-сценарии с API и PostgreSQL
```

`npm run test:showcase` поднимает только web на порту 4313 и блокирует запросы к API: сценарии проверяют лендинг, демо-полку, поиск, добавление книги, статистику, карточку года, темы, локали, reduced motion, sitemap, robots и метаданные. `npm run test:e2e` требует Docker и контейнер `book-db`: Playwright создаёт отдельную тестовую базу, применяет миграции и удаляет её после прогона. Веб-тесты не запускают Next.js, NestJS или PostgreSQL.

## Деплой

1. Создайте базу в Neon и используйте её строку подключения как `DATABASE_URL`.
2. Импортируйте `render.yaml` как Render Blueprint. Задайте `DATABASE_URL` и `UI_URL`, равный точному origin сайта на Vercel. Добавьте `GOOGLE_API_KEY` секретом Render: он нужен только API. `JWT_SECRET` Render сгенерирует сам; сборка применит миграции Prisma после компиляции.
3. Импортируйте репозиторий в Vercel с пресетом Next.js, корневой директорией `apps/web` и Node.js 24. Разрешите сборке доступ к файлам за пределами корневой директории, чтобы использовать общий lockfile. Задайте `NEXT_PUBLIC_API_URL` с origin Render и сгенерируйте `AUTH_SECRET`.
4. Проверьте `GET /health` на Render, зарегистрируйте пользователя, войдите на Vercel и убедитесь, что сохранённая книга остаётся после перезагрузки библиотеки.

Секреты не коммитятся в репозиторий и не передаются в чат.

## Документация

- [Архитектура](docs/architecture.md)
- [Продуктовый план](docs/product/plan.md) и [журнал решений](docs/product/decisions.md)
- [Исследование и предложение](docs/product/proposal.html)
- [Дизайн-кит](docs/product/design-kit.md)
- [ADR](docs/adr/)

---

## English

**A personal library for your books.** Find books, build your shelf, track what you have read, rate books and see your reading stats. The public demo opens without signing up and works without the API, while the product itself is bilingual (RU/EN) and supports light and dark themes.

[Open demo](https://book-tracker-ten-swart.vercel.app/en/demo) · [Русская версия](https://book-tracker-ten-swart.vercel.app/ru/demo) · [GitHub](https://github.com/Alexei-Krivchikov/book-tracker) · [Swagger](https://book-tracker-monorepo-api.onrender.com/api) · [Architecture](docs/architecture.md) · [Plan](docs/product/plan.md) · [ADR](docs/adr/)

### Screenshots

The screenshot table above shows the landing page and demo shelf in Russian and English, in both light and dark themes.

### Features

- **Public showcase.** `/ru` and `/en` landings explain the product, the author's role, the stack and link to the demo, repository and API docs. `/ru/demo` and `/en/demo` run on sample data: a shelf with reading-status filters, sample-catalog search, adding Dune Messiah to the shelf, reading stats and an expandable reading-year card.
- **Demo without the API.** Search debounces typing by 400 ms, simulates a response after 300 ms, cancels stale results and shows loading, empty and error states without any backend request. State lives in browser memory: switching language or theme keeps the screen, filter, query, results and added book, while F5 resets the demo. The explicit theme choice survives reloads.
- **Personal app.** Sign-in and registration, Google Books search with an Open Library fallback, a personal library with reading status, rating and removal, and persistence after reload.
- **Two themes and two locales.** Light “paper library” and dark palettes; symmetric `/ru/...` and `/en/...` URLs, `<html lang>`, self-canonical and `hreflang` with `x-default`, `sitemap.xml`, `robots.txt` and `noindex` on private pages.
- **Checks.** Jest for the API, Vitest and React Testing Library for web modules, Playwright for public and end-to-end scenarios, and GitHub Actions on every push and pull request.

### Case study: from problems to decisions

1. **Search must not depend on a single catalog.** Google Books is tried first and Open Library is used as a single fallback attempt when the primary catalog fails; an empty primary result ends the search. A double failure returns HTTP 502 as Problem Details with a machine-readable code and `requestId`. HTTP contracts are checked by generating TypeScript types from OpenAPI and verifying them in CI. Playwright covers the fallback catalog, an empty result, loading, an error and a retry.
2. **Monorepo with independent releases.** `apps/web` (Next.js) and `apps/api` (NestJS, Prisma, PostgreSQL) share one root lockfile. Code is organized around modules with their own model, UI and tests; ESLint forbids importing another module's internals and dependency cycles. The public demo is a separate in-memory module, so the showcase works even when the API is asleep or unavailable.
3. **Authorization and a durable personal library.** Auth.js manages the session and NestJS authorizes requests with a JWT; the owner is taken from the verified token. Uniqueness of `userId + externalId` is enforced in PostgreSQL, and other readers' records return 404. Adding or removing a book refreshes every cached result of the current reader by `externalId`; on failure the confirmed state stays visible and retry is offered. End-to-end Playwright scenarios verify adding, status, rating, removal, retry and persistence after reload against real web, NestJS and a separate test database.
4. **Playwright as the acceptance boundary.** Three levels of checks: Jest for API modules, Vitest and React Testing Library for web models and components, Playwright for the browser. Public scenarios abort every request to the API and fail if the showcase touches the backend; they cover both locales, light and dark themes, 390 and 1280 px, reduced motion, language switching during search and layout stability. The library and fallback-catalog scenarios start web, API and a separate database in the `book-db` container.
5. **A hiring showcase, not just CRUD.** A public landing and demo without sign-up, two themes, bilingual routing, hand-built CSS/SVG covers with no hotlinked images, an honest “Demo · sample data” badge, decision records and a product plan, and measurable checks in CI.

### Stack

| Layer | Technologies |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Auth.js, TanStack Query, Tailwind CSS and CSS modules, lucide-react |
| API | NestJS 11, Prisma 7, PostgreSQL, JWT, Swagger/OpenAPI |
| Tests | Jest, Supertest, Vitest, React Testing Library, Playwright |
| Infrastructure | GitHub Actions, Vercel, Render, Neon |

### Local setup

1. Use Node.js 24 and run `npm ci` from the repository root.
2. Start PostgreSQL. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` and `JWT_SECRET`. Set `GOOGLE_API_KEY` for the primary Google Books catalog; keep it server-side and never expose it in the web app.
3. Copy `apps/web/.env.example` to `apps/web/.env.local` and set `AUTH_SECRET`. Generate an independent value for each secret: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
4. Run `npm run db:migrate` and `npm run prisma:gen -w book-tracker-api`.
5. Run `npm run dev:api` and `npm run dev:web` in separate terminals.

| Workspace | Local URL |
| --- | --- |
| `apps/web` | http://localhost:38470 |
| `apps/api` | http://localhost:38471 |

On an empty database, create a user with `POST /auth/register` using an email and password, then sign in through the web app. API docs are available at [Swagger UI](http://localhost:38471/api).

### OpenAPI contracts

Run `npm run openapi:generate` after changing an API contract. It updates [the OpenAPI document](apps/api/openapi.json) and [the web adapter types](apps/web/src/shared/api/openapi.generated.ts) together. The generator and Swagger share one document builder and need neither a running API nor a database. Run `npm run openapi:check` to verify both artifacts without rewriting them; CI runs the same check.

### Tests

From the repository root:

```sh
npm run lint:web       # ESLint, module boundaries and import cycles
npm run build          # compile web and API
npm run test:api       # NestJS unit tests (Jest)
npm run test:web       # Vitest and React Testing Library
npm run test:showcase  # public Playwright scenarios without API or database
npm run test:e2e       # end-to-end Playwright scenarios with API and PostgreSQL
```

`npm run test:showcase` starts only the web app on port 4313 and blocks requests to the API. It covers the landing, demo shelf, search, adding a book, stats, the year card, themes, locales, reduced motion, sitemap, robots and metadata. `npm run test:e2e` needs Docker and the `book-db` container: Playwright creates a separate test database, applies migrations and drops it after the run. Web tests need neither Next.js, NestJS nor PostgreSQL.

### Deployment

1. Create a Neon database and use its connection string as `DATABASE_URL`.
2. Import `render.yaml` as a Render Blueprint. Set `DATABASE_URL` and `UI_URL` to the exact Vercel site origin. Add `GOOGLE_API_KEY` as a Render secret; it is used only by the API. Render generates `JWT_SECRET`, and the build applies Prisma migrations after compiling the API.
3. Import this repository into Vercel with the Next.js preset, `apps/web` as the root directory and Node.js 24. Allow the build to access files outside the root directory so it can use the root lockfile. Set `NEXT_PUBLIC_API_URL` to the Render origin and generate `AUTH_SECRET`.
4. Verify `GET /health` on Render, register a user, sign in on Vercel and verify that a saved book remains after reloading the library.

Secrets are never committed to the repository or shared in chat.

### Documentation

- [Architecture](docs/architecture.md)
- [Product plan](docs/product/plan.md) and [decision log](docs/product/decisions.md)
- [Research and proposal](docs/product/proposal.html)
- [Design kit](docs/product/design-kit.md)
- [ADR](docs/adr/)
