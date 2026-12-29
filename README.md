# Techdome Eye EMR

An outpatient day for an eye hospital: six role consoles on one patient and visit record. See [PLAN.md](PLAN.md) for the design, integrity rules and cuts, and [docs/API.md](docs/API.md) for the endpoints and progress so far.

## Layout

- `apps/api`: NestJS API, all business rules
- `apps/web`: Next.js interface, no business rules
- `packages/shared`: Zod contracts used by both

## Run locally

Needs Node 22.12 or newer (22.x), pnpm 8.5.1 and Postgres 15 or newer. Copy `apps/api/.env.example` to `apps/api/.env` and set the database URLs and `SEED_USER_PASSWORD`.

```sh
pnpm install
pnpm db:setup
pnpm dev
```

`db:setup` runs the migrations and loads the seed. It is safe to run again.

Open http://localhost:3000. The API runs on http://localhost:4000/api/health.

## Checks

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:db
pnpm build
```

`test:db` creates a temporary database next to `TEST_DATABASE_URL` and drops it afterwards.

`pnpm lint` is the quick everyday check. CI runs `pnpm lint:full`, which adds the slower type-aware rules.

CI runs the same checks on every push to `main` and every pull request.

## Deploy

1. **API on Render:** New > Blueprint, pick this repository. `render.yaml` holds the settings and asks for `DATABASE_URL` (Neon). Migrations run at every start.
2. **Web on Vercel:** import this repository, set Root Directory to `apps/web`, and set `API_ORIGIN` to the Render URL without a trailing slash.
3. **Seed production once:** run `pnpm db:setup` locally with `DATABASE_URL` and `SEED_USER_PASSWORD` set to the production values in the shell. Until this is done, every sign-in gets 401. Running it again resets the password of the seeded users.

`API_ORIGIN` is read at build time, so redeploy the web app after changing it. Both hosts redeploy on every push to `main`.

## Seed data

The brief's `eye-emr-seed.json` was not supplied, so `apps/api/src/database/seed/eye-emr-seed.json` is built from the brief.

- **From the brief:** Dr. Arjun Rao, Consultation 500, OCT Retina 2,500, MICS 35,000 General and 48,000 Private with a 10% discount limit, the 25 December holiday, OT-1, OT-2 and the 09:30 slot.
- **Invented:** the other user names, Twin and Deluxe package prices, other services, discount limits, diagnoses, medicines, holidays and slot times. OPD services cost the same in every bed category.

Usernames: `frontoffice`, `optometrist`, `arjun`, `kavita`, `counselor`, `billing`, `admin`. All share `SEED_USER_PASSWORD`.
