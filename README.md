# ECommerce

A small online shop built as microservices. A customer browses products, adds them to a cart and buys them with a mock payment. One admin manages products and sees orders. No real payment is taken and no card details are stored.

## Links

| What | Where |
|---|---|
| Repository | https://github.com/ChhengHab17/Ecommerce |
| Docker Hub | _to be added_ |
| Live site | _to be added (HTTPS not set up yet)_ |
| Live API gateway | http://175.41.181.29:8080/gateway-health |
| Grafana | http://175.41.181.29:3002/ |

## Architecture

```
   user-ui (3000)        admin-ui (3001)
            \               /
            api-gateway (8080)
   /order        /product        everything else
     |               |                 |
order-service   product-service   auth-service
   (5003)           (5002)            (5000)
     |               |                 |
  order_db       product_db         auth_db        (MongoDB Atlas)
```

- product-service asks auth-service whether the caller is the admin.
- order-service asks auth-service who the customer is, and asks product-service for prices and stock.
- auth-service also uses Redis (Upstash) for one-time codes; product-service uses ImageKit for images.

| App | Port | What it does |
|---|---|---|
| `api-gateway` | 8080 | Single entry point: `/order` and `/product` go to those services, everything else to auth |
| `auth-service` | 5000 | Sign up, login, tokens, seeded admin account |
| `product-service` | 5002 | Product catalogue, stock, image upload |
| `order-service` | 5003 | Checkout with mock payment, order history |
| `user-ui` | 3000 | Customer site |
| `admin-ui` | 3001 | Admin site |

## Environment variables

Copy the examples and fill in real values. Never commit a `.env` file.

```powershell
Copy-Item .env.example .env
foreach ($a in "api-gateway","auth-service","product-service","order-service") { Copy-Item apps\$a\.env.example apps\$a\.env }
```

| Variable | Used by | Notes |
|---|---|---|
| `GRAFANA_ADMIN_PASSWORD` | root `.env` | Grafana login (user `admin`) |
| `DOCKERHUB_USERNAME`, `TAG` | root `.env` on the VM | Which images to pull |
| `PORT`, `CORS_ORIGIN` | every service | `CORS_ORIGIN` is a comma-separated list of site URLs |
| `AUTH_SERVICE_URL`, `PRODUCT_SERVICE_URL`, `ORDER_SERVICE_URL` | gateway, services | Compose overrides these with container names |
| `DATABASE_URL` | auth, product, order | One database per service |
| `ACCESS_TOKEN_SECRET` | auth, product | Must be the same in both |
| `REFRESH_TOKEN_SECRET`, `REDIS_URL`, `SMTP_*` | auth | |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | auth | Seeds the admin account at startup; skipped if unset |
| `IMAGEKIT_*` | product | Image upload |
| `INTERNAL_API_KEY` | product, order | Same value in both |
| `COOKIE_SECURE` | auth | Set to `false` only when serving over plain HTTP |
| `NEXT_PUBLIC_API_URL` | user-ui, admin-ui | Gateway URL, baked in at build time (a GitHub Actions variable in CI) |

## Run locally with Docker

Needs Docker Desktop and the `.env` files above. Your IP must be on the Atlas allow list.

```bash
docker compose -f docker-compose.yml -f docker-compose.observability.yml up --build -d
curl http://localhost:8080/gateway-health
```

| Local address | What |
|---|---|
| http://localhost:3000 | Customer site |
| http://localhost:3001 | Admin site |
| http://localhost:8080 | API gateway |
| http://localhost:3002 | Grafana |
| http://localhost:9090 | Prometheus |

## Run without Docker

```bash
npm ci
npx prisma generate
npx nx serve @org/auth-service
npx nx serve @org/product-service
npx nx serve @org/order-service
npx nx serve @org/api-gateway
npx nx dev @org/user-ui
npx nx dev @org/admin-ui
```

Tests: `npx nx run-many -t test -p @org/auth-service @org/product-service @org/order-service @org/api-gateway`

## Monitoring

Every backend service exposes `GET /metrics` and logs each request. Prometheus scrapes the metrics, Promtail sends container logs to Loki, and Grafana shows both.

Grafana loads its data sources and the **Ecommerce** dashboard from `observability/grafana/` at startup. The dashboard shows service up, orders created, request rate, p95 response time, 5xx errors, CPU, memory and error logs.

### Error demo

Shows how to trace a failed checkout. Needs order-service running.

```bash
EMAIL=<account email> PASSWORD=<password> bash scripts/error-demo.sh
```

The script stops product-service, tries to check out, and waits while you search Loki:

```
{container="order-service"} |~ "(?i)error"
```

**Why it fails:** order-service never trusts prices from the browser, so it asks product-service for them. With product-service stopped that request cannot connect, order-service returns HTTP 500, and no order is saved and no stock is taken.

## CI/CD

`.github/workflows/ci.yml` has two jobs:

- **`test`** runs on pull requests and pushes to `main`: install, generate the Prisma client, run the backend tests.
- **`build-push`** runs on pushes to `main` after `test` passes, and pushes `<DOCKERHUB_USERNAME>/<service>:latest` and `:<commit sha>` to Docker Hub.

Repository secrets: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` (access token with write permission).

## Deploy to AWS EC2

The VM only pulls the images CI published. It never builds code.

1. **Create the VM:** Ubuntu 24.04, t3.medium, 20 GB, with an Elastic IP. Open ports 22 (your IP only), 3000, 3001, 8080 and 3002.
2. **Install Docker:**
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu   # then log in again
   ```
3. **Copy to `~/ecommerce`:** `docker-compose.prod.yml`, `docker-compose.observability.yml`, the whole `observability/` folder, and each `apps/<service>/.env`.
4. **Allow the VM's IP** in MongoDB Atlas under Network Access.
5. **Create `~/ecommerce/.env`** with `DOCKERHUB_USERNAME` and `GRAFANA_ADMIN_PASSWORD`, then:
   ```bash
   alias dc='docker compose -f docker-compose.prod.yml -f docker-compose.observability.yml'
   dc pull && dc up -d
   ```

To redeploy, run the last command again. To roll back, set `TAG=<older commit sha>` in `~/ecommerce/.env`.

| Symptom | Cause |
|---|---|
| Gateway keeps restarting with `Host should not be empty` | A `*_SERVICE_URL` is missing from the gateway's `.env` |
| Logs show Mongo `ServerSelectionTimeout` | IP not on the Atlas allow list |
| `pull access denied` | Wrong `DOCKERHUB_USERNAME`, or CI has not pushed yet |

Logs: `dc logs -f <service>`.
