# syntax=docker/dockerfile:1

# Production image (forge, via Coolify): built by GitHub Actions, never on the
# server. The final stage holds only the built front (dist/) and the bundled
# server (dist-server/): no node_modules, no sources.

# --- Build ---------------------------------------------------------------------
FROM node:26-alpine AS build
WORKDIR /app

# Node 25+ no longer ships Corepack: install it to get the Yarn version of
# package.json (packageManager).
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install --global corepack@0.36.0 && corepack enable

COPY package.json yarn.lock .yarnrc.yml ./
RUN --mount=type=cache,target=/root/.yarn/berry/cache \
    yarn install --immutable

COPY . .

# Read by Vite at build time (public value: credits address of the
# subscription page).
ARG VITE_SUBSCRIPTION_CREDITS_ADDRESS

# Build args reach RUN as environment variables. An empty one would hide the
# front's own fallback (`value ?? default` keeps ''), so it is unset instead.
RUN [ -n "$VITE_SUBSCRIPTION_CREDITS_ADDRESS" ] || unset VITE_SUBSCRIPTION_CREDITS_ADDRESS; \
    yarn build && yarn build:server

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
