# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --workspace book-tracker-api
COPY apps/api apps/api
RUN npm run build:api

FROM base
ENV NODE_ENV=production
RUN --mount=type=cache,target=/root/.npm npm ci --workspace book-tracker-api --omit=dev
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN npm run prisma:gen --workspace book-tracker-api
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER node
CMD ["node", "dist/src/main.js"]
