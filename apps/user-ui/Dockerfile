# user-ui image. Build from the repo root, because the site imports the shared packages/ and the root lockfile:
#   docker build -f apps/user-ui/Dockerfile --build-arg NEXT_PUBLIC_API_URL=http://localhost:8080 -t user-ui .
# NEXT_PUBLIC_API_URL is baked into the JS at build time, so build the deployed image with the VM's public API URL.
# Layers are ordered so a code-only change reuses the cached node_modules: only the small app layer is rebuilt and pushed.

FROM node:24-slim AS base
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true NEXT_TELEMETRY_DISABLED=1

# Only the package.json files and the lockfile, so the install below stays cached until dependencies change
FROM base AS manifests
COPY . .
RUN find . -type f ! -name package.json ! -name package-lock.json -delete

FROM base AS deps
COPY --from=manifests /app ./
RUN npm ci

FROM deps AS build
ARG NEXT_PUBLIC_API_URL
# an empty URL would build a site that calls itself instead of the API
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "set --build-arg NEXT_PUBLIC_API_URL" && exit 1)
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
COPY . .
RUN npx nx build @org/user-ui

# shortcut: keeps the whole workspace's prod deps, switch to output: 'standalone' if image size matters
FROM deps AS prod-deps
RUN npm prune --omit=dev

FROM base
ENV NODE_ENV=production PORT=3000
COPY --from=prod-deps /app/package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/apps/user-ui ./apps/user-ui
WORKDIR /app/apps/user-ui
USER node
EXPOSE 3000
# next start reads PORT; call next directly so npx never tries to download it
CMD ["node", "/app/node_modules/next/dist/bin/next", "start"]
