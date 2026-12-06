# One image per backend app: docker build -f docker/backend.Dockerfile --build-arg APP=auth-service .
# APP is the folder name under apps/ (api-gateway, auth-service, product-service, order-service).

FROM node:24-slim AS build
# Prisma's engine needs openssl
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true
COPY . .
RUN npm ci
RUN npx prisma generate
ARG APP
RUN npx nx build @org/${APP} --configuration=production
# shortcut: keeps the whole workspace's prod deps (incl. next/react), split per-app deps if image size matters
RUN npm prune --omit=dev

FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ARG APP
ENV APP=${APP}
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
# src stays because auth-service reads email templates from apps/auth-service/src at runtime
COPY --from=build /app/apps/${APP} ./apps/${APP}
USER node
CMD node apps/${APP}/dist/main.js
