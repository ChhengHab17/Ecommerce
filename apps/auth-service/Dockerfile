# auth-service image. Build from the repo root, because the app imports the shared packages/ and the root lockfile:
#   docker build -f apps/auth-service/Dockerfile -t auth-service .

FROM node:24-slim AS build
# Prisma's engine needs openssl
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true
COPY . .
RUN npm ci
RUN npx prisma generate
RUN npx nx build @org/auth-service --configuration=production
# shortcut: keeps the whole workspace's prod deps (incl. next/react), split per-app deps if image size matters
RUN npm prune --omit=dev

FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
# src stays because auth-service reads its email templates from apps/auth-service/src at runtime
COPY --from=build /app/apps/auth-service ./apps/auth-service
USER node
EXPOSE 5000
CMD ["node", "apps/auth-service/dist/main.js"]
