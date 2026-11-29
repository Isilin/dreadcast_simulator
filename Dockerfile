# syntax=docker/dockerfile:1

# Production image (forge, via Coolify): built by GitHub Actions, never on the
# server. The final stage holds only the built front (dist/) and the bundled
# server (dist-server/): no node_modules, no sources.

# --- Build ---------------------------------------------------------------------
# glibc (Debian): the Vite+ binaries are only experimental on musl (Alpine).
FROM node:26-slim AS build
WORKDIR /app

# Node 25+ no longer ships Corepack: install it to get the pnpm version of
# package.json (packageManager).
# No git here: pnpm install must not set up the pre-commit hook (prepare).
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    VP_GIT_HOOKS=0
RUN npm install --global corepack@0.36.0 && corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store

COPY . .

# Read by Vite at build time (public value: credits address of the
# subscription page).
ARG VITE_SUBSCRIPTION_CREDITS_ADDRESS

# Build args reach RUN as environment variables. An empty one would hide the
# front's own fallback (`value ?? default` keeps ''), so it is unset instead.
RUN [ -n "$VITE_SUBSCRIPTION_CREDITS_ADDRESS" ] || unset VITE_SUBSCRIPTION_CREDITS_ADDRESS; \
    pnpm build && pnpm build:server

# --- Runtime -------------------------------------------------------------------
FROM node:26-alpine
WORKDIR /app

# The image only runs on forge, against its own database: it applies the
# pending migrations at startup (server/node.ts), DB_MIGRATE=0 to skip.
ENV NODE_ENV=production \
    PORT=3000 \
    STATIC_ROOT=/app/dist \
    MIGRATIONS_DIR=/app/migrations \
    DB_MIGRATE=1

COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/dist-server ./dist-server
COPY --from=build --chown=node:node /app/server/db/migrations ./migrations

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "--enable-source-maps", "dist-server/index.js"]
