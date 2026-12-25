# syntax=docker/dockerfile:1
# PREGMAT image (plan Phase 7b, NFR-025, decision 6): built once per `main` commit for linux/amd64,
# tested on the preview, promoted unchanged to production. No build arguments and no
# environment-specific values: preview and production differ only in runtime variables (plan §2.4).
#
#   docker build --target runner  -t pregmat:<sha> .           # the app (Next.js standalone server)
#   docker build --target migrate -t pregmat-migrate:<sha> .   # runs `npm run migrate` and exits
#
# The standalone output does not ship the Payload CLI, so migrations get their own target built
# from the same sources. The same image runs the account commands where only the host reaches the
# database (first Administrator, second-factor reset; Phase 7b review MAJOR 2):
#   docker run --rm -it <env> pregmat-migrate:<sha> npm run seed -- admin <email>
# Phase 8 adds what the catalogue seed needs (data/placeholder).

ARG NODE_IMAGE=node:24.22.3-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The build needs no database and no secrets (ADR-004, plan §2.4); lib/env.ts checks the
# environment only when the server starts.
RUN npm run build

# Migrations (plan §6 migration rule) and the account commands: full node_modules and the Payload
# config. Files stay owned by root, so the process cannot change its own code.
FROM ${NODE_IMAGE} AS migrate
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NPM_CONFIG_UPDATE_NOTIFIER=false
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.json payload.config.ts payload-types.ts ./
COPY cms ./cms
COPY lib ./lib
COPY migrations ./migrations
COPY scripts/seed.ts ./scripts/seed.ts
USER node
CMD ["npm", "run", "migrate"]

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Root-owned code (the process cannot rewrite it); only the image optimizer cache is writable.
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
RUN mkdir -p .next/cache && chown node:node .next/cache
# The non-root user of the official Node image (uid 1000).
USER node
EXPOSE 3000
# Cloud Run ignores HEALTHCHECK and sets PORT=8080; Docker Compose on the VPS uses it.
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
