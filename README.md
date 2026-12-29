# Techdome Eye EMR

An outpatient day for an eye hospital: six role consoles on one patient and visit record. See [PLAN.md](PLAN.md) for the design and ERD, and [docs/API.md](docs/API.md) for the endpoints.

- **API:** https://eye-emr-api.onrender.com/api/health. It sleeps when idle on the free plan, so open this link a minute before a demo.
- **Web:** _add the Vercel URL here_
- **Logins:** `frontoffice`, `optometrist`, `arjun`, `kavita`, `counselor`, `billing`, `admin`. The shared password is sent separately.

## Architecture

1. The web app is interface only. It proxies `/api` to the API, so the session cookie stays first-party.
2. Controllers parse, validate and respond.
3. Services hold the rules and depend on interfaces.
4. Repositories are the only layer that touches the database.
5. Pure calculations live in `packages/shared/src/domain` and are used by both sides.
6. Zod schemas in `packages/shared` define every request and response.
7. Every endpoint is closed unless a role is listed on it.
8. Money is integer paise. Discounts are hundredths of a percent.
9. Each write and its audit row share one transaction.
10. Hospital dates use Asia/Kolkata and come from an injected clock.

The [ERD is in PLAN.md](PLAN.md#erd-sketch).

## How the rules are enforced

- **Gapless bill numbers:** saving locks the visit, the bill, the advances and then the counter row, in one transaction. A failed save rolls the counter back.
- **One patient per theatre slot:** a partial unique index on confirmed bookings.
- **Signed visits:** every clinical write locks the visit row and checks the signature.
- **Allergies:** checked by salt when signing, again on the server.
- **An order or package is billed once:** a unique index on its source.
- **Old prices:** a bill line keeps its own copy of the name, rate and discount limit.
- **Advances:** row locks and a check constraint, so a balance cannot go below zero.
- **Lost edits:** a `version` on auto-saved records, bookings and drafts. An old version gets 409.

## Caching

Master lists are cached in the API's memory, behind a `MasterCache` interface. Searches return `X-Cache: HIT` or `MISS`. A master write clears its list after the transaction commits, and a version check stops an older read from being stored afterwards. Patient, visit and bill responses are never cached and send `Cache-Control: no-store`.

This is correct for one API instance, which is how it is deployed. Running more needs a shared cache behind the same interface.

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

## Evaluator script

Results from a local run. `apps/api/test/database/evaluator.dbtest.ts` runs all 30 steps through the API on a fresh database. The live URL still needs its own run.

| Steps | What is checked                                      | Result |
| ----- | ---------------------------------------------------- | ------ |
| 1–2   | Registration, one visit per day                      | Pass   |
| 3–5   | Complaint search, duplicates, allergy                | Pass   |
| 6–8   | Glass prescription, corrected IOP, handover          | Pass   |
| 9–12  | Eye required, allergy block, signing and lock        | Pass   |
| 13–17 | Estimate, discount limit, slot protection            | Pass   |
| 18–21 | Advance, draft and saved bill                        | Pass   |
| 22–24 | Package bill, payment mismatch, nothing left to pull | Pass   |
| 25–27 | Rate change, duplicate code, cache                   | Pass   |
| 28–29 | `no-store` headers, role check                       | Pass   |
| 30    | Ten parallel saves, ten consecutive numbers          | Pass   |

The numbers in the script (`AR/26-27/0001`, `OP/26-27/0001`) need a database with no earlier bills or receipts.

## Cut, and why

- **Live queue push:** the queue refreshes every 5 seconds instead, which is simpler to run on free hosts.
- **First bill creating a visit:** the front office starts visits. The brief marks this as nice to have.
- **Validity dates, package master and approval slabs:** bonus items.

## Known limits

- "Rate editable" is stored on a service, but billing always uses the rate list.
- A complaint added from the search always needs an eye. The admin can change that.
- Two admins editing the same master item at once: the last save wins. Both saves are in the audit log.

## Seed data

The brief's `eye-emr-seed.json` was not supplied, so `apps/api/src/database/seed/eye-emr-seed.json` is built from the brief.

- **From the brief:** Dr. Arjun Rao, Consultation 500, OCT Retina 2,500, MICS 35,000 General and 48,000 Private with a 10% discount limit, the 25 December holiday, OT-1, OT-2 and the 09:30 slot.
- **Invented:** the other user names, Twin and Deluxe package prices, other services, discount limits, diagnoses, medicines, holidays and slot times. OPD services cost the same in every bed category.

All seven users share `SEED_USER_PASSWORD`.
