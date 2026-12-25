# Sweety — Blood Glucose Tracker

A full-stack demonstration blood glucose tracking web application built with **React + TypeScript + Vite + Tailwind CSS**, **Node.js + Express + TypeScript**, and **PostgreSQL** (`pg` with parameterized SQL).

> **Disclaimer:** Sweety is designed for blood glucose tracking only. It does not provide medical diagnosis or treatment advice. The `40–600 mg/dL` reading range and 4-readings-per-day limit are application constraints, not clinical thresholds.

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Recharts 2, Lucide React, Zod |
| **Backend** | Node.js (≥ 20), Express 4, TypeScript, `pg` (parameterized SQL), `bcrypt`, `jsonwebtoken`, Zod, Helmet, CORS, `cookie-parser` |
| **Database** | PostgreSQL 16 with version-controlled SQL migrations |
| **Testing** | Vitest 3, Supertest 7, React Testing Library, `jsdom` |
| **Tooling & Containers** | ESLint 9, npm workspaces (root `package-lock.json`), Docker Compose, Nginx 1.27 |

---

## Features

### Required Features
- **Authentication & Authorization**
  - Sign up, login, logout, session restore (`/api/auth/me`), and change password (`/api/auth/change-password`).
  - Password show/hide eye toggle on Login, Sign Up, and Change Password forms.
  - Email normalization (`trim().toLowerCase()`) with case-insensitive unique index in PostgreSQL.
  - Password hashing with `bcrypt` (never stored or returned in plaintext).
  - JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` configurable for HTTPS production).
  - Double-submit CSRF protection (`sweety_csrf` cookie + `X-CSRF-Token` header) and strict CORS allowlist with Origin validation.
  - Every reading and report query is scoped strictly to the authenticated user's `user_id`.
- **Blood Glucose Readings CRUD**
  - Add, view, edit, and delete readings across exactly four time slots:
    1. `Morning (fasting)`
    2. `After breakfast`
    3. `After lunch`
    4. `After dinner`
  - Interactive slot selector clearly marks available vs already-recorded slots for the chosen date.
  - Exact validation enforced on **both** frontend and backend, backed by PostgreSQL `CHECK` and `UNIQUE` constraints:
    - Required value: `"Please enter a glucose value."`
    - Integer 40–600 inclusive: `"Value must be a whole number between 40 and 600 mg/dL."`
    - One reading per user/date/slot: `"You already have an After lunch reading for this date."` (dynamic slot name)
    - Max 4 readings per user/day: `"You can add only 4 readings per day."`
    - No future dates: `"Date cannot be in the future."`
  - Safe concurrent request handling using PostgreSQL transaction-scoped advisory locks (`pg_advisory_xact_lock`) plus `UNIQUE(user_id, reading_date, time_slot)`.
  - Editing a reading excludes its own `id` from duplicate detection.
  - Delete confirmation modal and immediate refresh of lists and summaries.
- **Reports**
  - All reports return and display **Highest**, **Lowest**, **Average (1 decimal place)**, and **Number of readings**, with a friendly empty state (never showing a misleading `0` average).
  - **Daily**: selected date only, listed in chronological slot order.
  - **Month-to-date**: 1st day of the selected month through the selected date, inclusive.
  - **Previous Month (`monthly`)**: the **entire previous calendar month** (e.g., for `2026-10-15`, covers `2026-09-01` through `2026-09-30`), accurately handling Jan/Dec year rollovers, leap years, and 28/29/30/31-day months.
- **UI & Accessibility**
  - Clean teal/blue healthcare palette, white cards, `tabular-nums` for readings, collapsible desktop sidebar, fixed mobile navigation drawer, and compact medical disclaimer footer.
  - Accessible labels, visible focus indicators, keyboard-dismissible modals, loading/empty/success/error states.

### Implemented Bonuses
- **Pagination** on `GET /api/readings?page=1&limit=20` with `total`, `totalPages`, `hasNext`, and `hasPrev` metadata.
- **Recharts Line Chart** on Month-to-Date and Previous Month reports with labeled dates, `mg/dL` Y-axis, custom hover tooltip, and empty state.
- **Docker Compose** reproducible stack (`postgres` with healthcheck, `backend` with automatic migrations on startup, `frontend` served via Nginx reverse proxy).
- **Frontend React Testing Library tests** covering `ReadingForm`, `SummaryCards`, `PasswordInput`, `AccountPage`, `DisclaimerBanner`, and `Layout`.

---

## Architecture

```
sweety-blood-glucose-tracker/
├── client/                     # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/         # Layout, ReadingForm, SummaryCards, GlucoseChart, Modals
│   │   ├── constants/          # Time slots, limits, exact validation messages
│   │   ├── context/            # AuthContext (session, CSRF token, timezone/today)
│   │   ├── lib/                # Typed API client, calendar date helpers, Zod schemas
│   │   ├── pages/              # Login, Register, Dashboard, Readings, Reports, Account
│   │   ├── test/               # Vitest + React Testing Library tests
│   │   └── types/              # API contract types
│   ├── Dockerfile
│   └── nginx.conf              # Serves SPA & proxies /api to backend
├── server/                     # Node.js + Express + TypeScript + pg
│   ├── src/
│   │   ├── config/             # Zod-validated environment configuration
│   │   ├── constants/          # Shared slot definitions & exact error messages
│   │   ├── db/
│   │   │   ├── migrations/     # Version-controlled SQL migrations
│   │   │   ├── migrate.ts      # Migration runner (schema_migrations table)
│   │   │   ├── pool.ts         # pg Pool + DATE OID 1082 string parser
│   │   │   └── seed.ts         # Repeatable synthetic demo data seed
│   │   ├── middleware/         # requireAuth, csrfProtection, errorHandler
│   │   ├── repositories/       # Parameterized SQL data access layer
│   │   ├── routes/             # Thin Express routers
│   │   ├── services/           # Business logic & authorization enforcement
│   │   ├── utils/              # Calendar date math, JWT, cookies, AppError
│   │   └── validation/         # Zod request/query/param schemas
│   ├── tests/                  # Vitest + Supertest unit & DB integration tests
│   └── Dockerfile
├── docker/
│   └── init-test-db.sql        # Initializes sweety_test_db in Docker Postgres
├── docker-compose.yml
├── .env.example
└── package.json                # npm workspaces root
```

---

## Prerequisites

- **Node.js** `>= 20.x` (tested on `v26.13.1`) and **npm** `>= 10.x`
- **PostgreSQL 16** (either via Docker Compose or a local installation)
- **Docker & Docker Compose** (recommended for reproducible setup)

> **Windows PowerShell note:** If script execution policy blocks `npm`, use `npm.cmd` instead.

---

## Setup & Running Locally

### Option A: Docker Compose (Recommended — Full Stack)

1. Copy the example environment file and customize secrets if desired:
   ```bash
   cp .env.example .env
   ```
2. Build and start PostgreSQL, backend (runs migrations automatically on startup), and frontend:
   ```bash
   docker compose up --build -d
   ```
3. (Optional) Seed the synthetic demo account:
   ```bash
   docker compose exec backend node dist/db/seed.js
   ```
4. Open the app:
   - Frontend: http://localhost:8080
   - Backend health check: http://localhost:4000/api/health

To stop everything:
```bash
docker compose down
```

### Option B: Local Development (Postgres in Docker + Hot-Reload Node/Vite)

1. Install dependencies from the workspace root:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and update `JWT_SECRET` (minimum 16 chars; use 32+ random chars in production).
3. Start PostgreSQL (this also creates `sweety_test_db`):
   ```bash
   docker compose up -d postgres
   ```
4. Run migrations and repeatable synthetic seed:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. Start the backend and frontend in separate terminals:
   ```bash
   npm run dev:server   # http://localhost:4000
   npm run dev:client   # http://localhost:5173 (proxies /api -> localhost:4000)
   ```

---

## Environment Variables

Copy `.env.example` to `.env` before running locally or deploying. Never commit `.env` or real secrets.

| Variable | Description | Default / Example |
|----------|-------------|-------------------|
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `PORT` | Backend HTTP port | `4000` |
| `APP_TIMEZONE` | IANA timezone used to compute "today" for future-date checks | `UTC` |
| `AUTO_MIGRATE` | Run pending SQL migrations automatically on server startup (`true` in Docker Compose) | `false` |
| `DATABASE_URL` | PostgreSQL connection string for development/production | `postgresql://sweety:sweety_dev_password@localhost:5432/sweety_db` |
| `TEST_DATABASE_URL` | Separate PostgreSQL database for automated backend tests | `postgresql://sweety:sweety_dev_password@localhost:5432/sweety_test_db` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `POSTGRES_PORT` | Used by `docker-compose.yml` to configure PostgreSQL | `sweety` / `sweety_dev_password` / `sweety_db` / `5432` |
| `JWT_SECRET` | Secret for signing session JWTs (min 16 chars; use 32+ random chars in production) | `replace-with-a-long-random-secret-at-least-32-characters` |
| `JWT_EXPIRES_IN` | Session JWT expiry duration | `7d` |
| `COOKIE_SECURE` | Mark auth cookies `Secure` (`true` required behind HTTPS in production) | `false` |
| `COOKIE_SAME_SITE` | Cookie `SameSite` attribute (`lax`, `strict`, `none`) | `lax` |
| `BCRYPT_ROUNDS` | `bcrypt` cost factor (`4`–`15`) | `10` |
| `CORS_ORIGIN` | Comma-separated allowed browser origins | `http://localhost:5173,http://localhost:8080` |
| `VITE_API_BASE_URL` | Optional frontend API base path override | `/api` |
| `DEMO_USER_NAME` / `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` | Synthetic demo account created by `npm run db:seed` | `Maya Demo` / `demo@sweety.local` / `DemoPass123!` |

> Note: `docker-compose.yml` defines a placeholder fallback for `JWT_SECRET` only so local evaluation containers start cleanly. Always override `JWT_SECRET` and database credentials in `.env` for any non-local environment.

---

## Synthetic Demo Account

Created by `npm run db:seed` using **synthetic demonstration data only** (configurable via `.env`):

| Field | Default Value |
|-------|---------------|
| Name | `Maya Demo` |
| Email | `demo@sweety.local` |
| Password | `DemoPass123!` |

The seed script is idempotent (`ON CONFLICT DO NOTHING`): re-running it never overwrites existing readings or user edits. It spans ~65 days across the previous two calendar months through today and leaves 2 slots open on today so you can immediately try adding readings.

---

## API Endpoints

All endpoints return JSON. Protected endpoints require the `sweety_token` HttpOnly cookie. Mutating authenticated requests require the `X-CSRF-Token` header matching the `sweety_csrf` cookie.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | No | Server, database connectivity, configured timezone, and `today` |
| `POST` | `/api/auth/register` | No | Create account, normalize email, hash password, set session cookies |
| `POST` | `/api/auth/login` | No | Authenticate user and set HttpOnly JWT + CSRF cookies |
| `POST` | `/api/auth/logout` | No | Clear session cookies |
| `GET` | `/api/auth/me` | Yes | Return current user, CSRF token, timezone, and `today` |
| `POST` | `/api/auth/change-password` | Yes | Verify current password and update bcrypt password hash |
| `GET` | `/api/readings?date=YYYY-MM-DD&page=1&limit=20` | Yes | Paginated readings list (optional date filter) |
| `POST` | `/api/readings` | Yes | Create reading (`readingDate`, `timeSlot`, `glucoseValue`) |
| `GET` | `/api/readings/:id` | Yes | Fetch a single reading owned by the authenticated user |
| `PATCH` | `/api/readings/:id` | Yes | Update reading (excludes self from duplicate check) |
| `DELETE` | `/api/readings/:id` | Yes | Delete a reading owned by the authenticated user |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Yes | Summary + readings in chronological slot order |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Yes | Summary + daily average series from 1st of month through date |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Yes | Summary + daily average series for the **entire previous month** |

---

## Testing, Linting & Production Build

```bash
# Type checking
npm run typecheck

# ESLint
npm run lint

# Automated tests (backend uses TEST_DATABASE_URL / sweety_test_db)
npm run test:server
npm run test:client
npm test

# Production builds
npm run build
```

> Make sure `sweety_test_db` is running and reachable at `TEST_DATABASE_URL` before running `npm run test:server`. The test suite runs migrations and truncates only the **test** database between cases.

---

## Notes: Assumptions, Design Decisions & Timezone Handling

1. **Calendar Dates & Timezones (`DATE` OID 1082):**
   - `reading_date` is stored as a PostgreSQL `DATE`.
   - `node-postgres` normally parses `DATE` values into JavaScript `Date` objects at local midnight, which can shift a date backwards/forwards when serialized to JSON in UTC. Sweety registers `pg.types.setTypeParser(1082, (val) => val)` so `DATE` values always remain exact `'YYYY-MM-DD'` strings end-to-end.
   - "Today" for the future-date check is computed using `Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE })` (defaults to `UTC`, configurable in `.env`, e.g., `Asia/Kolkata`). The active timezone and server `today` are returned by `/api/auth/me` and `/api/health` and displayed on the Account page.
2. **Previous-Month Report Boundaries:**
   - All range math uses pure UTC integer year/month arithmetic (`new Date(Date.UTC(year, month, 0)).getUTCDate()` for month length), avoiding daylight-saving or timezone bugs during Jan/Dec rollovers and leap-year Februaries.
3. **Concurrency & Data Integrity:**
   - Database constraints guarantee valid range (`CHECK (glucose_value BETWEEN 40 AND 600)`), valid slot (`CHECK (time_slot IN (...))`), and uniqueness (`UNIQUE (user_id, reading_date, time_slot)`).
   - Transactions acquire `pg_advisory_xact_lock(hashtext('sweety:<userId>:<date>'))` so concurrent inserts/edits serialize cleanly and return accurate `409`/`400` messages rather than `500` errors.
   - Updating a reading across dates locks both dates in sorted order to avoid deadlocks.
4. **Authentication & Security:**
   - **Password Hashing:** User passwords are hashed with `bcrypt` using per-user salts (`BCRYPT_ROUNDS` env var, default `10`) and are never stored, logged, or returned in plaintext.
   - **HttpOnly JWT Cookie:** Signed session JWTs are stored in an `HttpOnly`, `SameSite=Lax` cookie (`sweety_token`) so client-side JavaScript cannot access them via XSS.
   - **CSRF Protection:** On login, register, and session restore, the server issues a double-submit `sweety_csrf` cookie paired with a required `X-CSRF-Token` header on mutating authenticated requests, alongside an `Origin` check against the `CORS_ORIGIN` allowlist.
   - **User Scoping:** Ownership is enforced in SQL (`WHERE id = $1 AND user_id = $2`). Accessing another user's reading returns `404` so IDs cannot be enumerated.
   - **Production HTTPS Note:** `COOKIE_SECURE=false` is used only for local HTTP development (`http://localhost`). Set `COOKIE_SECURE=true` behind HTTPS in production.
5. **Future Improvements (Intentionally Out of Scope):**
   - **Redis Report Caching:** Cache daily/MTD/monthly summaries keyed by `userId:type:date` with explicit invalidation on reading create/update/delete.
   - **BullMQ Reminder Jobs:** Scheduled background reminders for missed reading slots.
   - **Clinician / Caregiver Read-Only Role:** Explicit consent-based sharing with audit logging.
   - **CSV/PDF Export & Password Reset Flow.**
   - **Upgrade Recharts v2 → v3 & ESLint v9 → v10** when desired (pinned to stable compatible versions for this release).

---

## Troubleshooting

- **`docker: failed to connect to the docker API`**: Start Docker Desktop and wait until it reports "Engine running".
- **`npm : File npm.ps1 cannot be loaded` (Windows PowerShell)**: Run `npm.cmd` instead of `npm`.
- **`Missing/invalid environment configuration`**: Verify `.env` exists at the repository root and contains `DATABASE_URL` and a `JWT_SECRET` at least 16 characters long.
- **Database connection refused during `npm run test:server`**: Ensure PostgreSQL is running and `sweety_test_db` exists (`docker compose up -d postgres`).
- **`Invalid or missing CSRF token (403)` in manual curl tests**: Login stores both `sweety_token` and `sweety_csrf`. Pass the `sweety_csrf` value (or `csrfToken` from the JSON response) in the `-H "X-CSRF-Token: ..."` header.

---

## Submission Checklist

- [x] Verify no `.env` file or real credentials are tracked or present in Git history.
- [x] Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` with passing results.
- [x] Verify Docker Compose startup (`postgres`, `backend`, `frontend` healthy) and repeatable seed (`node dist/db/seed.js`).
- [x] Push to a public GitHub repository with committed `package-lock.json` (`https://github.com/Coder-Tarun01/Sweety-Blood-Glucose-Tracker`).
- [ ] Optional: Capture and add desktop/mobile screenshots to `README.md` using the synthetic demo account.
- [ ] Prepare a brief, truthful AI-assistance disclosure if requested by the recruiter.

---

## 2–3 Minute Demo Walkthrough Script

1. **Intro & Auth (30s):** Open `/register` or `/login` and sign in with `demo@sweety.local` / `DemoPass123!`. Highlight the password eye toggle, HttpOnly JWT cookie + double-submit CSRF protection, and concise medical disclaimer footer.
2. **Dashboard Overview (30s):** Point out the calm healthcare layout, collapsible sidebar, selected date picker, summary KPI cards (with 1-decimal average), 4-slot daily progress strip showing open slots for today, and recent readings.
3. **Readings CRUD & Validation (45s):** Navigate to `/readings`. Open **Add reading** and demonstrate:
   - Submitting empty → `"Please enter a glucose value."`
   - Entering `39` or `120.5` → `"Value must be a whole number between 40 and 600 mg/dL."`
   - Picking an already-recorded slot → `"You already have an After lunch reading for this date."`
   - Adding a valid reading, editing it (excluding self from duplicate check), and deleting with the confirmation modal.
4. **Reports & Chart (45s):** Navigate to `/reports`. Switch between **Daily** (chronological slot order), **Month-to-date** (1st through selected date), and **Previous Month** (entire previous calendar month, e.g. pick Jan 15 to show full December rollover). Hover the Recharts line chart tooltip and pick an empty past date to show the friendly empty state (`—`, never misleading `0`).
5. **Account & Wrap-up (15s):** Open `/account` to show Email Address, Member Since, readable Time Zone, **Secure Session** indicator, **Change Password**, and logout control. Mention PostgreSQL constraints, parameterized SQL, advisory locks, and automated tests.
