# auth-service image. Build from the repo root, because the app imports the shared packages/ and the root lockfile:
#   docker build -f apps/auth-service/Dockerfile -t auth-service .
# Layers are ordered so a code-only change reuses the cached node_modules: only the small app layer is rebuilt and pushed.

FROM node:24-slim AS base
# Prisma's engine needs openssl
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true

# Only the package.json files and the lockfile, so the install below stays cached until dependencies change
FROM base AS manifests
COPY . .
RUN find . -type f ! -name package.json ! -name package-lock.json -delete

FROM base AS deps
COPY --from=manifests /app ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate

FROM deps AS build
COPY . .
RUN npx nx build @org/auth-service --configuration=production

# shortcut: keeps the whole workspace's prod deps (incl. next/react), split per-app deps if image size matters
FROM deps AS prod-deps
RUN npm prune --omit=dev

FROM base
ENV NODE_ENV=production
COPY --from=prod-deps /app/package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
# src stays because auth-service reads its email templates from apps/auth-service/src at runtime
COPY --from=build /app/apps/auth-service ./apps/auth-service
USER node
EXPOSE 5000
CMD ["node", "apps/auth-service/dist/main.js"]
