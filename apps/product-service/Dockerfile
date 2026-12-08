# product-service image. Build from the repo root, because the app imports the shared packages/ and the root lockfile:
#   docker build -f apps/product-service/Dockerfile -t product-service .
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
RUN npx nx build @org/product-service --configuration=production

# shortcut: keeps the whole workspace's prod deps (incl. next/react), split per-app deps if image size matters
FROM deps AS prod-deps
RUN npm prune --omit=dev

FROM base
ENV NODE_ENV=production
COPY --from=prod-deps /app/package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/apps/product-service ./apps/product-service
USER node
EXPOSE 5002
CMD ["node", "apps/product-service/dist/main.js"]
