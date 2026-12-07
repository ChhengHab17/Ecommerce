# ECommerce

A multi-vendor e-commerce platform. Users register and shop, sellers open a shop and manage products and discount codes, and an admin manages the catalogue. The backend is split into microservices behind an API gateway, packaged as Docker images, published by CI, and deployed to an AWS EC2 VM with Prometheus, Loki and Grafana for monitoring.

**Live gateway:** http://54.179.227.52:8080/gateway-health

## Architecture

```
            user-ui (3000)   admin-ui (3001)
                     \         /
                   api-gateway (8080)
                  /                 \
     /  → auth-service (5000)   /product → product-service (5002)
           |       \                  |      \
           |      Redis (Upstash)     |     ImageKit (images)
           |                          |
           +---- MongoDB Atlas -------+
                                      product-service calls auth-service
                                      (GET /api/loggedinUser) to check admins

   Prometheus ← /metrics on every service      Promtail → Loki ← container logs
                         \                         /
                              Grafana (3002)
```

| Service | Port | What it does |
|---|---|---|
| `api-gateway` | 8080 | Single entry point. `/product/*` goes to product-service, everything else to auth-service. |
| `auth-service` | 5000 | Users, sellers, shops, login, OTP (Redis), JWT cookies, seeded admin account. |
| `product-service` | 5002 | Categories, products, discount codes, image upload (ImageKit). |
| `user-ui`, `admin-ui` | 3000, 3001 | Next.js frontends. Not part of the Docker deployment. |

Every backend service exposes `GET /metrics` for Prometheus and logs each request.

## Repository layout

```
apps/              api-gateway, auth-service, product-service, user-ui, admin-ui
packages/          shared code: error-handler, middleware (auth, metrics), lib (prisma, redis, imageKit)
prisma/            schema.prisma (MongoDB)
docker/            backend.Dockerfile (one file for all backend services), frontend.Dockerfile
observability/     prometheus.yml, promtail.yml
docker-compose.yml                  local stack, builds the images
docker-compose.prod.yml             VM stack, pulls the images from Docker Hub
docker-compose.observability.yml    Prometheus, Loki, Promtail, Grafana
.github/workflows/ci.yml            tests, then build and push images
```

## Environment variables

Each backend service reads its own `apps/<service>/.env`. Copy the examples and fill in real values:

```powershell
foreach ($a in "api-gateway","auth-service","product-service") { Copy-Item apps\$a\.env.example apps\$a\.env }
```

| Variable | Used by | Notes |
|---|---|---|
| `PORT` | all | 8080, 5000, 5002 |
| `CORS_ORIGIN` | all | Comma-separated frontend origins |
| `AUTH_SERVICE_URL`, `PRODUCT_SERVICE_URL` | gateway | Compose sets these to the container names |
| `AUTH_SERVICE_URL` | product-service | Compose sets it to `http://auth-service:5000` |
| `DATABASE_URL` | auth, product (and gateway, for site config) | MongoDB Atlas connection string |
| `ACCESS_TOKEN_SECRET` | auth, product | Must be the same in both |
| `REFRESH_TOKEN_SECRET`, `REDIS_URL`, `SMTP_*` | auth | |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | auth | Seeds the admin account on startup; skipped if unset |
| `IMAGEKIT_*` | product | Image upload |
| `INTERNAL_API_KEY` | product | Service-to-service key for internal routes |

`.env` files are git-ignored. Never commit them.

## Run locally without Docker

```bash
npm ci
npx prisma generate
npx nx serve @org/auth-service
npx nx serve @org/product-service
npx nx serve @org/api-gateway
npx nx dev @org/user-ui        # http://localhost:3000
npx nx dev @org/admin-ui       # takes 3001 when 3000 is in use
```

Run the tests with `npx nx run-many -t test -p @org/auth-service @org/product-service @org/api-gateway`.

## Run with Docker

Needs Docker Desktop (or Docker Engine with the compose plugin) and the three `.env` files above.

```bash
docker compose up --build -d
curl http://localhost:8080/gateway-health
curl http://localhost:8080/product/api/getCategories
```

Only the gateway is published on the host (port 8080). The services reach each other by container name inside the compose network. MongoDB and Redis stay on Atlas and Upstash, so your IP must be on the Atlas allow list.

**With monitoring:** add `GRAFANA_ADMIN_PASSWORD=<something>` to a `.env` file in the repo root, then:

```bash
docker compose -f docker-compose.yml -f docker-compose.observability.yml up --build -d
```

Grafana is at http://localhost:3002 (user `admin`). Prometheus is at http://localhost:9090. In Grafana, add the data sources `http://prometheus:9090` and `http://loki:3100`. Logs can be searched in Loki with, for example, `{container="product-service"} |= "error"`.

## CI/CD

`.github/workflows/ci.yml` has two jobs:

- **`test`** runs on every push and pull request: `npm ci`, `prisma generate`, then the tests of the three backend services.
- **`build-push`** runs only on pushes to `main`, after `test` passes. It builds `docker/backend.Dockerfile` once per service and pushes `<DOCKERHUB_USERNAME>/<service>:latest` and `:<commit sha>` to Docker Hub.

Repository secrets needed (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `DOCKERHUB_USERNAME` | Docker Hub username (not the email) |
| `DOCKERHUB_TOKEN` | Docker Hub personal access token with Read, Write, Delete |

## Deploy to AWS EC2

The VM only pulls the images CI published. It never builds code.

### 1. Create the VM

EC2 → Launch instance:

- **AMI:** Ubuntu Server 24.04 LTS, **type:** t3.medium (2 vCPU, 4 GB), **storage:** 20 GB gp3.
- **Key pair:** create one (`.pem`) and keep it in `~/.ssh`.
- **Security group inbound rules:** 22 (SSH, from your IP), 8080 (gateway), 3002 (Grafana).
- **Elastic IP:** allocate one and associate it with the instance, so the address survives restarts.

### 2. Install Docker

```bash
ssh -i ~/.ssh/<key>.pem ubuntu@<vm-ip>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
sudo systemctl enable docker
exit    # log in again so the docker group applies
```

On Windows, `ssh` refuses a key that other accounts can read. Fix it with:

```powershell
icacls $HOME\.ssh\<key>.pem /inheritance:r
icacls $HOME\.ssh\<key>.pem /grant:r "$($env:USERNAME):R"
```

### 3. Copy the files (from the repo root on your machine)

```powershell
$K="$HOME\.ssh\<key>.pem"; $H="ubuntu@<vm-ip>"
ssh -i $K $H "mkdir -p ~/ecommerce/apps/api-gateway ~/ecommerce/apps/auth-service ~/ecommerce/apps/product-service"
scp -i $K docker-compose.prod.yml docker-compose.observability.yml "$($H):~/ecommerce/"
scp -i $K -r observability "$($H):~/ecommerce/"
scp -i $K apps/api-gateway/.env     "$($H):~/ecommerce/apps/api-gateway/.env"
scp -i $K apps/auth-service/.env    "$($H):~/ecommerce/apps/auth-service/.env"
scp -i $K apps/product-service/.env "$($H):~/ecommerce/apps/product-service/.env"
```

### 4. Allow the VM in MongoDB Atlas

Atlas → Security → Network Access → Add IP Address → `<vm-ip>/32`. Wait until it shows Active.

### 5. Start the stack (on the VM)

```bash
cd ~/ecommerce
cat > .env <<'EOF'
DOCKERHUB_USERNAME=<dockerhub-user>
GRAFANA_ADMIN_PASSWORD=<password>
EOF
alias dc='docker compose -f docker-compose.prod.yml -f docker-compose.observability.yml'
dc pull && dc up -d
dc ps
curl http://localhost:8080/gateway-health
```

The app is then at `http://<vm-ip>:8080` and Grafana at `http://<vm-ip>:3002`.

### Redeploy and roll back

After a merge to `main` and a green CI run (`dc` is the alias from step 5; add it to `~/.bashrc` to keep it):

```bash
cd ~/ecommerce && dc pull && dc up -d
```

To roll back, add `TAG=<older commit sha>` to `~/ecommerce/.env` and run the same command. Remove the line to return to `latest`.

### Troubleshooting

| Symptom | Cause |
|---|---|
| `permission denied ... docker.sock` | Log out and back in after `usermod`. |
| Browser times out but `curl` on the VM works | Port missing from the security group. |
| Services restart, logs show Mongo `ServerSelectionTimeout` | VM IP not on the Atlas allow list. |
| `pull access denied` | Wrong `DOCKERHUB_USERNAME`, or CI has not pushed yet. |
| `Cannot GET /...` | Wrong path. Product routes are under `/product/api/...`. |

Logs: `dc logs -f <service>`.
