# Запуск на своём сервере

Docker Compose поднимает Next.js, NestJS и обратный прокси Caddy. PostgreSQL внешний: приложение подключается к нему по `DATABASE_URL`. [ADR 007](adr/007-portable-bff.md)

```mermaid
flowchart LR
  Browser[Браузер] -->|HTTPS| Caddy
  Caddy --> Web[web: Next.js BFF]
  Web --> Api[api: NestJS]
  Api --> DB[(PostgreSQL)]
  Migrate[migrate: prisma migrate deploy] --> DB
```

Наружу открыты только порты Caddy. API и Swagger доступны лишь внутри сети compose.

## Что нужно

- Docker Engine 25 или новее с Compose.
- PostgreSQL и пустая база в нём.
- Домен, указывающий на сервер, и открытые порты 80 и 443: Caddy сам получает сертификат. Без HTTPS вход не работает, потому что сессионная cookie выдаётся с признаком `Secure`.
- Доступ в интернет при сборке: web загружает шрифты из Google Fonts.

## Переменные окружения

Скопируйте [deploy/.env.example](../deploy/.env.example) в `deploy/.env`. Ключи конкретного хостинга не нужны.

| Переменная | Назначение |
| --- | --- |
| `SITE_ADDRESS` | Домен, который обслуживает Caddy |
| `WEB_ORIGIN` | Точный публичный origin (`https://домен`). Запись с другого origin отклоняется |
| `DATABASE_URL` | Строка подключения PostgreSQL. База на хосте Docker доступна как `host.docker.internal` (см. ниже) |
| `JWT_SECRET` | Длинная случайная строка |
| `GOOGLE_API_KEY` | Необязателен. Ключ Google Books, остаётся в API |
| `HTTP_PORT`, `HTTPS_PORT` | Необязательны. Порты хоста вместо 80 и 443, для локального запуска или внешнего балансировщика. Нестандартный HTTPS-порт укажите и в `WEB_ORIGIN`. Для получения сертификата домен всё равно должен принимать соединения на 80 или 443 |

Если PostgreSQL установлен прямо на Linux-хосте, по умолчанию он слушает только localhost, и `migrate` не подключится. Разрешите адрес и подсеть сети compose в `listen_addresses` и `pg_hba.conf`.

## Запуск и обновление

Из корня репозитория:

```sh
docker compose -f deploy/compose.yaml up --build --detach --wait
```

Сначала сервис `migrate` применяет миграции, после его успешного завершения стартует API. Команда возвращается, когда проверки готовности прошли: API отвечает на `/health` (включая запрос к базе), web отдаёт `/ru`. Для обновления получите новый код и повторите команду. Правку `deploy/Caddyfile` compose сам не подхватит: выполните `docker compose -f deploy/compose.yaml restart proxy`.

Проверки готовности есть у api и web. Получен ли сертификат, `--wait` не проверяет: смотрите `logs proxy`.

Состояние и журналы:

```sh
docker compose -f deploy/compose.yaml ps
docker compose -f deploy/compose.yaml logs --follow api web
```

Образы собираются и по отдельности, оба из корня репозитория:

```sh
docker build -f apps/api/Dockerfile -t book-tracker-api .
docker build -f apps/web/Dockerfile -t book-tracker-web .
```

## Проверка сборки

```sh
npm ci
npm run test:deploy
```

Нужны Docker, Chromium для Playwright и запущенный или остановленный контейнер `book-db` из локальной разработки. Второй контейнер PostgreSQL не создаётся: прогон заводит в `book-db` временную базу и удаляет её вместе со своими контейнерами. Контейнеры ходят в `book-db` через `host.docker.internal`, поэтому на Linux его порт должен быть опубликован не только на `127.0.0.1`. Стенд доступен на `https://localhost:4443` с сертификатом внутреннего центра Caddy. Каталоги отвечают фиксированными данными из [tests/e2e/catalogs.cjs](../tests/e2e/catalogs.cjs). [Сценарий](../deploy/verify/stack.spec.ts)

Результат от 25.12.2026 (Windows 11, Docker 29.7.2): `1 passed`.

| Шаг | Что проверено |
| --- | --- |
| `up --build --wait` | Миграции применены к пустой базе, api и web прошли проверки готовности |
| Вход | Регистрация и вход через прокси, cookie `__Host-book-tracker-session` |
| Поиск и запись | «Солярис» из фиксированного каталога сохранён в библиотеку |
| `restart web` | Сессия действует, книга на полке |
| Выход | Приватная страница снова требует входа |
| `stop api` | Демо ищет и добавляет книгу на полку |

Прогон не входит в CI. Получение настоящего сертификата для домена он не проверяет.
