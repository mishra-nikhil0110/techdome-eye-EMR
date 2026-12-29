# API and progress

Base URL in development: `http://localhost:3000/api` (through the web app) or `http://127.0.0.1:4000/api` (direct).

## Rules for every endpoint

- **Session:** signing in sets an HttpOnly cookie that lasts 12 hours. Without it, the answer is 401.
- **Roles:** each endpoint lists its roles. Any other role gets 403. An endpoint with no declared role is closed to everyone.
- **Validation:** Zod schemas in `packages/shared` check every body and ID. Bad input gets 422 with the fields listed.
- **Headers:** every response has `Cache-Control: no-store` and an `X-Request-Id`.
- **Privacy:** patient names and mobiles never appear in URLs, logs or error text.

Every error has the same shape. `fields` appears only when specific fields are wrong.

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields",
    "fields": { "mobile": "Enter a 10-digit mobile number" },
    "requestId": "6bc8baeb-f847-4722-b50e-380e906b4ffd"
  }
}
```

| Status | Code                | Meaning                         |
| ------ | ------------------- | ------------------------------- |
| 400    | `BAD_REQUEST`       | The request could not be read   |
| 401    | `UNAUTHENTICATED`   | Not signed in, or wrong details |
| 403    | `FORBIDDEN`         | The role cannot do this         |
| 404    | `NOT_FOUND`         | No such record or route         |
| 409    | `CONFLICT`          | The record has changed          |
| 422    | `VALIDATION_FAILED` | Input failed a rule             |
| 500    | `INTERNAL_ERROR`    | Unexpected failure              |

## Endpoints

| Method and path            | Roles                            | Purpose                           |
| -------------------------- | -------------------------------- | --------------------------------- |
| `GET /health`              | Public                           | Is the API running                |
| `POST /auth/login`         | Public                           | Sign in                           |
| `POST /auth/logout`        | Public                           | End the session                   |
| `GET /auth/me`             | Any signed-in role               | Who is signed in                  |
| `GET /doctors`             | Any signed-in role               | Active doctors                    |
| `POST /patients`           | Front office                     | Register a patient                |
| `POST /patients/search`    | Front office, billing, counselor | Find patients                     |
| `POST /visits`             | Front office                     | Start today's visit               |
| `GET /queue`               | Any signed-in role               | Today's visits by stage           |
| `GET /visits/:id/overview` | Any signed-in role               | One visit's journey and allergies |

### `GET /health`

Returns `{ "status": "ok", "time": "2026-12-29T11:55:00.578Z" }`. It does not check the database.

### `POST /auth/login`

Body: `{ "username": "arjun", "password": "..." }`

Returns `{ "id", "displayName", "role" }` and sets the cookie. A wrong username and a wrong password give the same 401.

### `POST /auth/logout`

No body. Deletes the session and returns 204.

### `GET /auth/me`

Returns `{ "id", "displayName", "role" }`.

### `GET /doctors`

Returns `[{ "id", "displayName" }]`.

### `POST /patients`

```json
{
  "firstName": "Ajay",
  "lastName": "Kumar",
  "gender": "MALE",
  "mobile": "9000000001",
  "dateOfBirth": "1968-03-14",
  "allowDuplicate": false
}
```

- Send either `dateOfBirth` or `ageYears`, never both. An age is stored as an estimated birth date.
- `gender` is `MALE`, `FEMALE` or `OTHER`. `mobile` is 10 digits.
- New patient: `{ "status": "REGISTERED", "patient": { "id", "uhid", "ageYears", ... } }`.
- Same mobile and first name as an existing patient: `{ "status": "POSSIBLE_DUPLICATE", "matches": [...] }`, and nothing is saved. Send again with `allowDuplicate: true` to register anyway.

### `POST /patients/search`

Body: `{ "query": "ajay" }`, 2 to 80 characters. Matches name, UHID or mobile and returns up to 10 patients. It is a POST so the search text stays out of URLs.

### `POST /visits`

Body: `{ "patientId", "doctorId" }`

Returns `{ "visit": { "id", "patientId", "doctorName", "visitDate", "stage", "signedAt" }, "isNew": true }`. A second request on the same day returns the same visit with `isNew: false`, even if both arrive together.

### `GET /queue`

Returns `{ "asOf", "entries": [{ "visitId", "patientName", "uhid", "doctorName", "stage", "stageEnteredAt" }] }`, longest wait first. The board refreshes every 5 seconds.

### `GET /visits/:id/overview`

Returns the patient, the visit, who registered it and when, `allergies`, `noKnownDrugAllergies` and `journey`, a list of `{ stage, enteredAt, enteredBy }`.

## What each step added

- **0, plan:** `PLAN.md` with the stack, ERD, integrity rules, endpoints and cuts.
- **1a, scaffold:** NestJS API, Next.js web app, shared contracts, error shape, CI, and Render and Vercel settings.
- **1b, database:** full schema and migrations, integrity rules as constraints, and a seed that is safe to run again.
- **1c, login and roles:** hashed passwords, sessions stored in the database, and one guard that checks the role on every endpoint.
- **1d, interface:** our own design, sign-in page, navigation by role, and a message when a role opens another console.
- **2, calculation rules:** near prescription, corrected IOP, dates, working days, financial year, discounts, advance use, payment checks and search order, in `packages/shared/src/domain`.
- **3, front office:** registration with duplicate warning, one visit a day, live queue, visit overview, and an audit row for each write.

## Not done yet

- The master-data cache with `X-Cache` moves from step 2 to step 4, where it is first used.
- The overview shows the journey only. Cards for each stage come with their consoles.
- Clicking a patient in the queue opens the overview for every role until the consoles exist.
- Nothing is deployed yet.
