# BookWise

Salon appointment booking site built from the BookWise SRS. The SRS controls product behavior and acceptance tests. `BookWise_Guide.pdf` is used only for visual direction.

## Local setup

1. Install Node.js 22 or newer and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL` and a private `AUTH_SECRET` (at least 32 characters). Keep `.env.local` out of version control.
4. Run `npm run dev` and open `http://localhost:3000`.

The development server deliberately refuses to start when required server configuration is missing. The database and authentication values are wired into later modules; until then, use a development PostgreSQL URL and a local-only random secret.

## M0 checks

```sh
npm run lint
npm run typecheck
npm run test
npm run test:e2e
```

The M0 browser gate checks the 1280px home page, the 768px layout, the 375px navigation menu, and horizontal overflow. Each later module adds its own test gate and reruns earlier gates before work proceeds.

## Database setup and M1 checks

M1 uses PostgreSQL with Prisma. Run `npm run db:generate`, then `npm run db:migrate` and `npm run db:seed` for the development database in `.env.local`. The seed is repeatable and creates sample users, stylists, services, availability, and base salon settings. Seed accounts use disabled random credentials until M2 authentication is configured.

Database integration tests only use `DATABASE_URL_TEST`. Copy `.env.test.example` to `.env.test.local`, point both database variables at a disposable database whose name contains `test`, then run `npm run db:migrate:test` twice, `npm run db:seed:test` twice, and `npm run test:db`. The test suite refuses a database name without `test` so it cannot run against the configured salon database by mistake. GitHub Actions provisions its own PostgreSQL service for these checks.

## M2 authentication

M2 adds customer registration, email verification, credential sign-in, customer/stylist/admin role routes, password reset, hashed one-time tokens, and database-backed rate limits. Development email links are printed by the server; transactional delivery needs a provider integration. Seed accounts have randomized disabled passwords.

Run `npm run test:db` for the M1 and M2 database integrity gates after configuring `.env.test.local`. The M2 browser gate checks auth page rendering, guest redirects, customer sign-in, and role enforcement when the isolated test database is configured.

## M3 public website

M3 adds database-backed home, service catalogue and details, stylist list and profiles, salon contact hours, policies, gallery and FAQ routes, plus sitemap and robots metadata. Public service and stylist queries exclude inactive records. Service links carry the selected service into `/book`; M5 expands that entry page into the full booking flow. The public browser gate checks seeded catalogue data, category filtering, service selection and mobile/tablet/desktop layouts.

## M4 availability and slot engine

`GET /api/slots?service=<id>&staff=ANY|<id>&date=YYYY-MM-DD` and `GET /api/available-days?service=<id>&staff=ANY|<id>&month=YYYY-MM` use the salon timezone, opening hours, linked active stylists, weekly availability, approved time off, closures, pending/confirmed bookings, service duration, buffer, lead time and slot interval. `npm test` covers the pure slot rules and invalid API parameters; `npm run test:db` checks database-backed slot/day lookup on the isolated seeded database.

## M5 customer booking

The booking wizard uses only M4 API slots, keeps the selected service/stylist/time through sign-in, validates contact details with shared Zod schemas, and confirms pay-at-salon bookings on the server. The server reloads price and duration, rechecks availability, writes the booking and audit record in one transaction, and relies on the PostgreSQL overlap constraint for races. Confirmation includes a private `.ics` download. The DB gate exercises two-way and ten-way slot races; the browser gate covers the signed-in flow and calendar download.

## Configuration needed for later modules

- PostgreSQL `DATABASE_URL` for schema, availability and booking modules.
- A separate disposable PostgreSQL `DATABASE_URL_TEST` for M1 database gates.
- Private `AUTH_SECRET` for secure sessions.
- `APP_URL`, salon `SALON_TIMEZONE` (defaults to `Asia/Karachi`) and `CURRENCY` (defaults to `PKR`).
- A free tier transactional email provider and its API key for verification, reset and confirmation messages. These emails can print to the server console during local development.
- A hosting URL and production environment values for deployment. No payment credentials are needed: Version 1 is pay-at-salon only.
