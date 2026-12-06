# One image per Next.js site:
#   docker build -f docker/frontend.Dockerfile --build-arg APP=user-ui --build-arg NEXT_PUBLIC_API_URL=http://localhost:8080 .
# NEXT_PUBLIC_API_URL is baked into the JS at build time, so build the deployed images with the VM's public API URL.

FROM node:24-slim AS build
WORKDIR /app
ENV NX_DAEMON=false NX_NO_CLOUD=true NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm ci
ARG APP
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN npx nx build @org/${APP}
# shortcut: keeps the whole workspace's prod deps, switch to output: 'standalone' if image size matters
RUN npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
ARG APP
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/${APP} ./apps/${APP}
WORKDIR /app/apps/${APP}
USER node
# next start reads PORT (default 3000)
CMD ["npx", "next", "start"]
