# Techdome Eye EMR: plan

One shared patient and visit record, used by six role consoles. The brief's 30-step evaluator script is the definition of done.

## Stack

| Part      | Choice                                      | Why                                                                          |
| --------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| API       | NestJS 11 on Render                         | Headless API with built-in dependency injection, guards and pipes            |
| Web       | Next.js on Vercel, UI only                  | Proxies `/api` to the API, so cookies stay first-party and no CORS is needed |
| Database  | Neon Postgres with Drizzle                  | Transactions, row locks and partial unique indexes                           |
| Cache     | In memory, behind a `MasterCache` interface | One API instance needs no shared cache. Redis can replace it later           |
| Contracts | Zod in `packages/shared`                    | One definition for API validation and web types                              |
| Tests     | Jest                                        | Concurrency tests run on a real Postgres test branch                         |

## Architecture

- Controllers parse, validate and respond. Services hold the rules and depend on interfaces. Repositories are the only layer that touches the database.
- `domain` holds pure calculations. The clock, cache and transactions are injected.
- Every error is `{ error: { code, message, fields?, requestId } }`. Every response is `no-store` unless a master read opts out.
- Money is integer paise. Hospital dates use Asia/Kolkata.
- Patient searches send their text in a POST body, so names and mobiles never appear in URLs or logs.

## ERD sketch

```mermaid
erDiagram
  USER ||--o{ AUDIT_LOG : writes
  PATIENT ||--o{ PATIENT_HISTORY : has
  PATIENT ||--o{ PATIENT_ALLERGY : has
  PATIENT ||--o{ VISIT : makes
  PATIENT ||--o{ ADVANCE_RECEIPT : pays
  VISIT ||--o{ VISIT_STAGE_EVENT : passes
  VISIT ||--o{ COMPLAINT : records
  VISIT ||--o{ VISION_READING : records
  VISIT ||--o| GLASS_RX : records
  VISIT ||--o{ IOP_READING : records
  VISIT ||--o{ DIAGNOSIS : records
  VISIT ||--o{ PRESCRIBED_MEDICINE : records
  VISIT ||--o{ INVESTIGATION_ORDER : records
  VISIT ||--o| SURGERY_ADVICE : records
  SURGERY_ADVICE ||--o{ SURGERY_BOOKING : leads_to
  VISIT ||--o{ BILL : billed_by
  BILL ||--|{ BILL_LINE : contains
  BILL ||--o{ BILL_PAYMENT : paid_by
  BILL ||--o{ RECEIPT_ADJUSTMENT : uses
  ADVANCE_RECEIPT ||--o{ RECEIPT_ADJUSTMENT : funds
  INVESTIGATION_ORDER |o--o| BILL_LINE : source_of
  SURGERY_BOOKING |o--o| BILL_LINE : source_of
  SERVICE ||--o{ RATE_LIST_ITEM : priced_by
  SERVICE ||--o{ INVESTIGATION_ORDER : ordered_as
```

Standalone tables: `SERIES_COUNTER` (series, financial year), `HOLIDAY`, `OT_SLOT`, and the complaint, diagnosis, medicine and salt masters. A package is a service in the package category, so it uses the same rate list.

## Integrity rules

| Rule                          | Enforced by                                                               |
| ----------------------------- | ------------------------------------------------------------------------- |
| One visit per patient per day | Unique (patient, visit date)                                              |
| Gapless bill numbers          | Save locks bill, visit, receipts, then the counter row in one transaction |
| No double-booked OT slot      | Partial unique index (theatre, date, slot) where CONFIRMED                |
| Sign-lock                     | Every clinical write locks and checks the visit row                       |
| No lost edits                 | `version` on auto-saved records, 409 on mismatch                          |
| An order is billed once       | Unique source order per active bill line; discarding a draft releases it  |
| Prices never drift            | Rate copied when a line is added; saved bills never recalculate           |
| Advance never below zero      | Row lock plus a check constraint                                          |
| No stale prices               | Versioned cache keys, bumped after each master write                      |

## Endpoints

- **Platform:** `GET /api/health`
- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Front office:** `POST /api/patients`, `POST /api/patients/search`, `GET /api/patients/:id`, `POST /api/visits`, `GET /api/queue`, `GET /api/visits/:id/overview`
- **Patient record:** `POST|DELETE /api/patients/:id/history`, `POST|DELETE /api/patients/:id/allergies`
- **Optometrist:** `GET /api/visits/:id/workup`, `POST|DELETE /api/visits/:id/complaints`, `PUT /api/visits/:id/vision`, `PUT /api/visits/:id/glass-rx`, `POST|PUT|DELETE /api/visits/:id/iop`, `POST /api/visits/:id/send-to-doctor`
- **Doctor:** `POST|DELETE /api/visits/:id/diagnoses`, `POST|PUT|DELETE /api/visits/:id/medicines`, `POST|DELETE /api/visits/:id/orders`, `PUT|DELETE /api/visits/:id/surgery-advice`, `PUT /api/visits/:id/review`, `POST /api/visits/:id/sign`
- **Counselor:** `GET /api/counselling/dashboard`, `GET /api/ot-slots`, `GET /api/visits/:id/booking`, `POST /api/visits/:id/booking/{confirm,pending,postpone,cancel}`
- **Billing:** `POST /api/receipts`, `POST /api/bills`, `GET|PUT|DELETE /api/bills/:id`, `POST /api/bills/:id/{investigations,package,save}`
- **Masters:** `GET /api/masters/{complaints,diagnoses,medicines,salts,services}`, `POST|PUT /api/masters/{complaints,medicines,services}`, `PUT /api/masters/services/:id/rates`

## Steps

Each step ends with passing tests, a check on the live URL and one or more commits.

0. Plan
1. Platform: scaffold and deploy, schema and seed, login and roles, design tokens and shared frame
2. Rules core: every calculation in section 7, plus the cache
3. Front office: evaluator steps 1–2
4. Optometrist: steps 3–8
5. Doctor: steps 9–12
6. Counselor: steps 13–17
7. Billing: steps 18–24 and 30
8. Admin: steps 25–27
9. Harden: steps 28–29, then the full script

## Decisions where the brief is open

- **DONE:** a signed visit is done when no order or confirmed package is left unbilled.
- **Bed categories:** General, Twin, Private and Deluxe, as in the text. The screens show five others, and the written rules win.
- **Pending surgery:** the patient stays in COUNSELOR. Postponing or cancelling with a reason sends them to BILLING.
- **Seed data:** the brief's seed file was not supplied, so ours is built from the brief. Invented values are listed in the README.
- **Interface:** our own design. The brief's screens only tell us which fields and actions are needed. RE, LE, allergy and AUTO colours follow the written rules.

## Expected cuts

- Queue refresh polls every 5 seconds instead of using server push.
- Validity dates, package master and approval slabs are bonus work and were not built.
- The rate list always shows every service, so there is no separate "load all services" button.
- Never cut: server-side rules, database constraints, audit and their tests.
- No bonus work until all 30 evaluator steps pass.
