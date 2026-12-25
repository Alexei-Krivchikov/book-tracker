# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --workspace book-tracker-ui
COPY apps/web apps/web
RUN NEXT_OUTPUT=standalone npm run build:web

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static apps/web/.next/static
COPY apps/web/public apps/web/public
# The image optimizer writes here at runtime.
RUN mkdir -p apps/web/.next/cache && chown node apps/web/.next/cache
WORKDIR /app/apps/web
USER node
CMD ["node", "server.js"]
