# FastKesh — Setup Guide (for a fresh machine)

This archive ships without `node_modules` and build folders to keep it small.
Follow these steps to get everything running locally.

## Prerequisites

Install these two things first:

1. **Docker Desktop** — https://www.docker.com/products/docker-desktop/ (start it and wait until it says "running")
2. **Node.js 20 LTS** — https://nodejs.org (check with `node -v`)

You do **not** need Java or Maven — the backend builds and runs inside Docker.

## 1. Start the backend (Postgres + Redis + Spring Boot)

From the project root folder:

```bash
docker compose up --build -d
```

The first run takes several minutes (it downloads images and compiles the backend).
Check that all three containers are healthy:

```bash
docker compose ps
```

When it's up, the API docs are at: http://localhost:8080/swagger-ui.html

> The `.env` and `.env.docker` files included in this copy contain freshly
> generated local-dev credentials. They only apply to the database created on
> your machine — nothing shared, nothing production.

## 2. Install frontend dependencies

From the project root (this installs all portals at once via npm workspaces):

```bash
npm install
```

## 3. Start the web portals

```bash
npm run start:portals
```

This starts three portals at once:

| Portal   | URL                    |
|----------|------------------------|
| Admin    | http://localhost:5173  |
| Merchant | http://localhost:5174  |
| Agent    | http://localhost:5175  |

The public site runs separately if you want it: `npm run start:public`

## Troubleshooting

- **`docker compose` not found** → older Docker uses `docker-compose` (with a hyphen).
- **Port already in use (5432/6379/8080)** → stop whatever else uses that port, or shut down other Postgres/Redis instances.
- **Backend container keeps restarting** → check logs: `docker compose logs backend`.
- **Portals show network errors** → the backend isn't up yet; wait for `docker compose ps` to show it healthy.
- **agent-mobile** (React Native app) is not needed for the above; setting it up requires the Android/iOS toolchains and is a separate exercise.

## Stopping everything

```bash
docker compose down        # stop backend + db (data is kept)
docker compose down -v     # stop AND wipe the database
```
