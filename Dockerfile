# syntax=docker/dockerfile:1
# One Dockerfile for all sites:  docker build --build-arg APP=shop .   or   APP=admin   or   APP=solar
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/shop/package.json apps/shop/
COPY apps/admin/package.json apps/admin/
COPY apps/solar/package.json apps/solar/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile

# Used by the "migrate" service (database schema) and for optional sample data
FROM deps AS tools
COPY . .
CMD ["pnpm", "db:push"]

FROM tools AS builder
ARG APP=shop
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @store/${APP} build

FROM node:22-alpine AS runner
ARG APP=shop
RUN apk add --no-cache tzdata && addgroup -S app && adduser -S app -G app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 TZ=Asia/Karachi PORT=3000 HOSTNAME=0.0.0.0 APP=${APP}
WORKDIR /app
COPY --from=builder --chown=app:app /repo/apps/${APP}/.next/standalone ./
COPY --from=builder --chown=app:app /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["sh", "-c", "node apps/$APP/server.js"]
