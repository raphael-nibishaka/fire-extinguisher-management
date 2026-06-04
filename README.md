# IgnisSafe Pro — Fire Extinguisher Management System (FEMS)

Microservices platform for TZW LTD: extinguisher inventory, inspections, maintenance, compliance, reporting, and role-based security.

## Architecture

- **Frontend:** React + Vite + Tailwind (`frontend/`)
- **API Gateway:** `services/gateway` (port 8080)
- **Microservices:** auth, user, extinguisher, inspection, maintenance, compliance, reporting, notification, audit
- **PostgreSQL:** one container, separate database per service (`fems_auth`, `fems_users`, …)

## Quick start (Docker)

**Prerequisite:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) must be **running** (Windows tray icon → “Engine running”).  
If you see `dockerDesktopLinuxEngine: The system cannot find the file specified`, Docker is not started.

```powershell
# From repo root (PowerShell) — requires .env and Docker Desktop running
npm run docker:up:build
# or:
docker compose --env-file .env -f docker/compose.yml up --build
```

- App UI: [http://localhost:5173](http://localhost:5173) (run frontend separately, see below)
- API: [http://localhost:8080/api/health](http://localhost:8080/api/health)
- Mailpit (dev email): [http://localhost:8025](http://localhost:8025)

### Windows — frontend only (PowerShell)

```powershell
Set-Location frontend
npm run dev
```

Use `;` instead of `&&` in PowerShell: `cd frontend; npm run dev`

### Recommended local dev (faster than full Docker build)

```powershell
# 1. Start Docker Desktop first
.\scripts\dev-local.ps1

# 2. In repo root — starts gateway, all services, and frontend
npm run dev
```

**Environment:** Copy [`.env.example`](.env.example) to `.env` at repo root (never commit `.env`). Docker and local dev load it via `--env-file .env`.

**Super admin** (from your `.env` after seed):

- `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` — set in `.env` only

**SMTP (Gmail):** Configure `SMTP_*` in `.env`. Use a [Google App Password](https://myaccount.google.com/apppasswords), not your regular Gmail password. Set `SMTP_USE_MAILPIT=true` for local capture without sending real mail.

## Production checklist (AGENTS.md)

- [ ] `.env` on server with strong `JWT_*`, `SERVICE_SECRET`, `POSTGRES_PASSWORD`
- [ ] `APP_PUBLIC_URL` set to your HTTPS frontend URL
- [ ] Gmail App Password in `SMTP_PASS` (no spaces)
- [ ] Rotate secrets if they were ever shared in chat or committed
- [ ] `docker compose --env-file .env -f docker/compose.yml up --build -d`

## Local development (no Docker for app code)

Run **Node** for gateway, microservices, and frontend. You still need **PostgreSQL** on your machine (not the full Docker stack).

### Prerequisites

- **Node.js 20+**
- **PostgreSQL 16+** listening on `localhost:5432`
- **`.env`** at repo root (copy from `.env.example`)

### 1. Create databases (one-time)

As a PostgreSQL superuser (e.g. `postgres`), from repo root:

```powershell
# Optional: app DB user (password must match .env POSTGRES_PASSWORD)
psql -U postgres -f docker/postgres/setup-local-role.sql

# Nine service databases
psql -U postgres -f docker/postgres/init-databases.sql
```

On Windows, use **pgAdmin** or `psql` from the PostgreSQL install folder if it is not on your PATH.

Ensure every `DATABASE_URL_*` in `.env` points at `localhost:5432` with the same user/password as your server (example uses user `fems`).

### 2. Bootstrap schema + seed

```powershell
npm run setup:local
```

Or: `.\scripts\dev-local.ps1 -NoDocker`

### 3. Run everything

```powershell
npm run dev
```

| URL | Purpose |
|-----|---------|
| http://localhost:5173 | Frontend |
| http://localhost:8080/api/health | API gateway |

**Email without Docker:** keep `SMTP_USE_MAILPIT=false` and use Gmail settings in `.env`, or install [Mailpit](https://github.com/axllent/mailpit/releases) locally and set `SMTP_HOST=localhost`, `SMTP_PORT=1025`, `SMTP_USE_MAILPIT=true`.

**Login:** `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from `.env` (created by user-service seed).

### Hybrid (Postgres in Docker, app on Node)

If you only want databases in Docker:

```powershell
docker compose --env-file .env -f docker/compose.yml up postgres mailpit -d
npm run setup:local
npm run dev
```

## Branding

Place `logo.png` at repo root or `branding/ignisafe-pro-logo.png`, then:

```bash
npm run sync-branding
```

Logo is used in the UI and embedded in transactional emails.

## Security model

| Role | Created by | Notes |
|------|------------|--------|
| `super_admin` | DB seed | Can create admins |
| `admin` | Super admin | Invite email → set password |
| `inspector` | Admin | Invite email → set password |
| `user` | Public register | Email verification required |

## Documentation

- [docs/prd.md](docs/prd.md)
- [docs/hld.md](docs/hld.md)
- [AGENTS.md](AGENTS.md)
