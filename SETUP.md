# FastKesh — Setup Guide (for a fresh machine)

This archive ships without `node_modules` and build folders to keep it small.
Follow these steps to get everything running locally.

## Prerequisites

Install these two things first:

1. **Docker Desktop** — https://www.docker.com/products/docker-desktop/ (start it and wait until it says "running")
2. **Node.js 20 LTS** — https://nodejs.org (check with `node -v`)

You do **not** need Java or Maven — the backend builds and runs inside Docker.

## 1. Start the backend (Postgres + Redis + Spring Boot)

First create the secrets files (they are git-ignored — never commit them):

```bash
cp .env.docker.example .env.docker   # fill in POSTGRES_PASSWORD, JWT_SECRET, SMS_GATEWAY_SECRET
```

Then, from the project root:

```bash
docker compose up --build -d
```

The first run takes several minutes (it downloads images and compiles the backend).
Check that all three containers are healthy:

```bash
docker compose ps
```

When it's up, the API docs are at http://localhost:8080/swagger-ui/index.html
(they require an admin login).

The backend runs with the `seed` profile, which creates three login accounts on
first boot — `admin@fastkesh.com`, `merchant@fastkesh.com`, `agent@fastkesh.com`.
Each gets a random temporary password, printed once to the backend log
(`docker compose logs backend | grep SEED`); the portal makes you change it at
first sign-in.

**Upgrading an existing install:** early migrations gave these three accounts the
password `admin123`, which is public in this repository. Migration V38 revokes it,
so after the upgrade `admin123` no longer works — the next boot prints a fresh
temporary password for each affected account in the same log line. (Without the
`seed` profile, a `SUPER_ADMIN` resets them from Team & Roles.)

The seeded `merchant@` account starts **pending**: activate it in the admin
portal (Merchants) before it can take payments — no merchant moves money until
it has been verified and activated.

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
