# API and progress

Base URL in development: `http://localhost:3000/api` (through the web app) or `http://127.0.0.1:4000/api` (direct).

## Rules for every endpoint

- **Session:** signing in sets an HttpOnly cookie that lasts 12 hours. Without it, the answer is 401.
- **Roles:** each endpoint lists its roles. Any other role gets 403. An endpoint with no declared role is closed to everyone.
- **Validation:** Zod schemas in `packages/shared` check every body and ID. Bad input gets 422 with the fields listed.
- **Headers:** every response has `Cache-Control: no-store` and an `X-Request-Id`. Master lists also send `X-Cache: HIT` or `MISS` from the server's in-memory cache.
- **Signed visits:** any clinical write to a signed visit gets 409.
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
| `GET /queue`               | Any signed-in role               | Today's and unfinished visits     |
| `GET /visits/:id/overview` | Any signed-in role               | One visit's journey and allergies |

Optometry, added in step 4:

| Method and path                            | Roles                                   | Purpose                     |
| ------------------------------------------ | --------------------------------------- | --------------------------- |
| `GET /masters/complaints?q=`               | Any signed-in role                      | Complaint type-ahead        |
| `GET /masters/salts?q=`                    | Any signed-in role                      | Allergy type-ahead          |
| `GET /masters/history-conditions?type=&q=` | Any signed-in role                      | History type-ahead          |
| `GET /visits/:id/workup`                   | Optometrist, doctor, counselor, billing | The whole workup            |
| `POST /visits/:id/complaints`              | Optometrist                             | Add a complaint             |
| `DELETE /visits/:id/complaints/:id`        | Optometrist                             | Remove a complaint          |
| `PUT /visits/:id/vision`                   | Optometrist                             | Save one vision row         |
| `PUT /visits/:id/glass-rx`                 | Optometrist                             | Save the glass prescription |
| `POST /visits/:id/iop`                     | Optometrist                             | Add an eye pressure reading |
| `DELETE /visits/:id/iop/:id`               | Optometrist                             | Remove a reading            |
| `POST /visits/:id/send-to-doctor`          | Optometrist                             | Hand the visit over         |
| `POST /patients/:id/allergies`             | Optometrist, doctor                     | Add an allergy              |
| `DELETE /patients/:id/allergies/:id`       | Optometrist, doctor                     | Remove an allergy           |
| `PUT /patients/:id/no-known-allergies`     | Optometrist, doctor                     | Set or clear NKDA           |
| `POST /patients/:id/history`               | Optometrist, doctor                     | Add a history entry         |
| `DELETE /patients/:id/history/:id`         | Optometrist, doctor                     | Remove a history entry      |

Doctor, added in step 5:

| Method and path                                  | Roles                                   | Purpose                                      |
| ------------------------------------------------ | --------------------------------------- | -------------------------------------------- |
| `GET /masters/diagnoses?q=`                      | Any signed-in role                      | Search by name or ICD code                   |
| `GET /masters/medicines?q=`                      | Any signed-in role                      | Search by name or salt                       |
| `GET /masters/services?q=&category=`             | Any signed-in role                      | Search by name, code, department or category |
| `GET /visits/:id/consultation`                   | Optometrist, doctor, counselor, billing | The doctor's whole record                    |
| `POST /visits/:id/diagnoses`                     | Doctor                                  | Add a diagnosis                              |
| `DELETE /visits/:id/diagnoses/:id`               | Doctor                                  | Remove a diagnosis                           |
| `POST /visits/:id/medicines`                     | Doctor                                  | Add or replace a medicine                    |
| `PUT /visits/:id/medicines/:id/allergy-override` | Doctor                                  | Override an allergy clash                    |
| `DELETE /visits/:id/medicines/:id`               | Doctor                                  | Remove a medicine                            |
| `POST /visits/:id/orders`                        | Doctor                                  | Order an investigation                       |
| `DELETE /visits/:id/orders/:id`                  | Doctor                                  | Remove an order                              |
| `PUT /visits/:id/surgery-advice`                 | Doctor                                  | Set the advised surgery                      |
| `DELETE /visits/:id/surgery-advice`              | Doctor                                  | Remove the advice                            |
| `PUT /visits/:id/review`                         | Doctor                                  | Set the review date                          |
| `POST /visits/:id/sign`                          | Doctor                                  | Sign, lock and route the visit               |

Counselor, added in step 6:

| Method and path                     | Roles     | Purpose                                                  |
| ----------------------------------- | --------- | -------------------------------------------------------- |
| `GET /counselling/dashboard`        | Counselor | Counts, today's counsellings, follow-ups due and OT list |
| `GET /ot-slots?date=`               | Counselor | Every theatre slot on a date, and whether it is taken    |
| `GET /visits/:id/booking`           | Counselor | The advised package, the booking and its defaults        |
| `POST /visits/:id/booking/confirm`  | Counselor | Book the slot and send the patient to billing            |
| `POST /visits/:id/booking/pending`  | Counselor | Keep the decision open until a follow-up date            |
| `POST /visits/:id/booking/postpone` | Counselor | Postpone and free the slot                               |
| `POST /visits/:id/booking/cancel`   | Counselor | Cancel the surgery                                       |

Billing, added in step 7:

| Method and path                  | Roles                 | Purpose                                            |
| -------------------------------- | --------------------- | -------------------------------------------------- |
| `POST /receipts`                 | Billing, front office | Take an advance, numbered `AR/26-27/0001`          |
| `GET /patients/:id/visits`       | Doctor, billing       | The patient's last 10 visits                       |
| `GET /visits/:id/billing`        | Billing               | Patient, receipts, bills and what is still to bill |
| `POST /bills`                    | Billing               | Start a draft bill for a visit                     |
| `GET /bills/:id`                 | Billing               | One bill with lines, payments and totals           |
| `PUT /bills/:id`                 | Billing               | Replace a draft's lines, payments and settings     |
| `DELETE /bills/:id`              | Billing               | Discard a draft and release what it pulled         |
| `POST /bills/:id/investigations` | Billing               | Pull the doctor's unbilled orders                  |
| `POST /bills/:id/package`        | Billing               | Pull the confirmed surgery package                 |
| `POST /bills/:id/save`           | Billing               | Number and lock the bill                           |

Admin, added in step 8:

| Method and path                                         | Roles              | Purpose                                         |
| ------------------------------------------------------- | ------------------ | ----------------------------------------------- |
| `GET /masters/{services,complaints,medicines}/all`      | Admin              | Full lists, inactive items included, not cached |
| `POST /masters/services`, `PUT /masters/services/:id`   | Admin              | Add or edit a service with its rates            |
| `PUT /masters/services/:id/rates`                       | Admin              | Change rates and the discount limit             |
| `POST /masters/complaints`                              | Admin, optometrist | Add a complaint, also from "Add as new"         |
| `PUT /masters/complaints/:id`                           | Admin              | Edit or deactivate a complaint                  |
| `POST /masters/medicines`, `PUT /masters/medicines/:id` | Admin              | Add or edit a medicine and its salts            |
| `POST /masters/salts`                                   | Admin              | Add a salt                                      |

Duplicate names and codes get 409, ignoring case and spaces. A changed department gets 422. Each write clears that list from the cache, so the next search is fresh.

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

Returns `{ "asOf", "entries": [{ "visitId", "patientName", "uhid", "doctorName", "visitDate", "stage", "stageEnteredAt" }] }`, longest wait first. It holds today's visits plus unfinished visits from the last 30 days. The board refreshes every 5 seconds.

### `GET /visits/:id/overview`

Returns the patient, the visit, who registered it and when, `allergies`, `noKnownDrugAllergies` and `journey`, a list of `{ stage, enteredAt, enteredBy }`.

### Master lists

Return up to 20 `{ "id", "name" }`, names that start with the text first. Complaints add `eyeRelated` and `isDefault`; with no text, only the default complaints are returned. History needs `type`: `OCULAR`, `SYSTEMIC` or `FAMILY`.

### Workup writes

Adding, removing and sending return 204. Saving vision or glass Rx returns the new `{ "version" }`.

- **Complaint:** `{ "complaintId", "site": "RE", "duration": { "value": 6, "unit": "M" } }`. The server works out the start date. `site` is required for eye-related complaints and refused for others (422). A duplicate gets 409.
- **Allergy:** `{ "saltId", "reaction"? }`. Adding one clears NKDA. Setting NKDA while an allergy is recorded gets 409.
- **History:** `{ "type", "condition", "relation"? }`. `relation` is required for `FAMILY` only.
- **Vision:** `{ "kind": "BCVA", "distanceRe", "distanceLe", "nearRe", "nearLe", "version" }`, one row per kind.
- **Glass Rx:** `{ "re": { "sph", "cyl", "axis", "add", "nearSph", "nearCyl", "nearAxis" }, "le": {...}, "version" }`. Powers go in steps of 0.25. A `near` value is an override; `null` means AUTO. Unusual values are saved and flagged on screen.
- **Eye pressure:** `{ "time": "09:30", "method": "NCT", "re", "le", "cctRe", "cctLe" }`. The workup returns `correctedRe` and `correctedLe`.

`version` starts at 0. Sending an old one gets 409, so two people cannot silently overwrite each other.

### Consultation writes

All return 204. An item needs `eye` (`RE`, `LE` or `BE`) if it is eye-related, and refuses it otherwise (422). A duplicate gets 409.

- **Diagnosis:** `{ "diagnosisId", "eye"? }`. The first one is primary. If it is removed, the next one becomes primary.
- **Medicine:** `{ "medicineId", "eye"?, "dose", "frequency", "days", "replacesId"? }`. With `replacesId`, the old medicine is removed in the same transaction.
- **Allergy clash:** the server compares the medicine's salts with the patient's allergies. The consultation returns `clashingSalts` and `isBlocking` for each medicine.
- **Override:** `{ "reason" }`, at least 3 characters. An allergy recorded after the override blocks again.
- **Order:** `{ "serviceId", "eye"? }`, investigations only.
- **Surgery advice:** `{ "packageServiceId", "eye", "priority", "counselorNote"? }`, packages only. One per visit.
- **Review:** `{ "value": 1, "unit": "M" }`. The server works out the date. One week is used if nothing is set.
- **Sign:** no body. Gets 409 if a clash is blocking, if the optometrist has not sent the patient, or if the visit is already signed. The patient goes to the counselor if surgery is advised, otherwise to billing.

### Booking writes

All return 204. Each body has the booking's `version`, 0 if there is none yet. An old version gets 409.

- **Confirm:** `{ "surgeonId", "surgeryDate", "theatre", "slotStart", "operationType", "anaesthesia", "eye", "bedCategory", "payor", "discountBps", "services": [{ "serviceId", "eye"?, "discountBps" }], "version" }`. Discounts are in hundredths of a percent, so 10% is `1000`.
- **Confirm is refused** with 422 for missing fields (they are named in the message), a past date, an unknown slot or a discount above the service's limit. A taken slot gets 409. A unique index in the database decides when two counselors confirm at the same moment.
- **Pending:** the same body plus `followUpDate`. Fields may be `null`. The patient stays with the counselor.
- **Postpone:** `{ "reason", "followUpDate"?, "version" }`. Frees the slot. The patient goes to billing and can be booked again later.
- **Cancel:** `{ "reason", "version" }`. Final. The patient goes to billing. Refused with 409 if the surgery is already on a bill.

The estimate uses the same shared pricing function on screen and on the server.

### Bills

- **Amounts** are in paise and discounts in hundredths of a percent. The server prices every line from the rate list and ignores prices from the client.
- **Update:** `{ "bedCategory", "autoAdjustAdvance", "lines": [{ "serviceId", "eye"?, "quantity", "discountBps" }], "payments": [{ "payMode", "amountPaise", "reference"? }], "version" }`. Changing the bed category reprices the draft.
- **Pull:** returns `{ "bill", "addedCount" }`. `addedCount` is 0 when everything is already on a bill. An order or package can be on one bill only.
- **Save:** optional body `{ "version" }`. Refused with 422 if the bill is empty, a discount needs approval, or payments do not equal the payable amount. The number `OP/26-27/0001` is taken in the same transaction, so a refused save leaves no gap.
- **After saving**, any change gets 409. The visit moves to done when no order or package is left to bill.

## What each step added

- **0, plan:** `PLAN.md` with the stack, ERD, integrity rules, endpoints and cuts.
- **1a, scaffold:** NestJS API, Next.js web app, shared contracts, error shape, CI, and Render and Vercel settings.
- **1b, database:** full schema and migrations, integrity rules as constraints, and a seed that is safe to run again.
- **1c, login and roles:** hashed passwords, sessions stored in the database, and one guard that checks the role on every endpoint.
- **1d, interface:** our own design, sign-in page, navigation by role, and a message when a role opens another console.
- **2, calculation rules:** near prescription, corrected IOP, dates, working days, financial year, discounts, advance use, payment checks and search order, in `packages/shared/src/domain`.
- **3, front office:** registration with duplicate warning, one visit a day, live queue, visit overview, and an audit row for each write.
- **4, optometrist:** complaints, history and allergies, vision, glass Rx and eye pressure with auto-save, hand-over to the doctor, and the master-data cache.
- **5, doctor:** diagnosis, medicines with the allergy block, investigations, surgery advice, review date, sign and lock, and a printable prescription.
- **6, counselor:** dashboard, surgery booking with live estimate and discount limit, protected OT slots, follow-ups, postpone and cancel.
- **7, billing:** advance receipts, draft and saved bills with gapless numbers, investigations and package pull, advance adjustment and split payments.
- **8, admin:** services, rate list, complaint and medicine masters, "Add as new" in the complaint search, and a card per stage on the overview.
- **9, hardening:** one test that runs all 30 evaluator steps, the full lint and the README.

The overview returns `summaries`, one per stage. Front office and admin get an empty list, because they do not read clinical data.
