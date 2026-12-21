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

## Configuration needed for later modules

- PostgreSQL `DATABASE_URL` for schema, availability and booking modules.
- Private `AUTH_SECRET` for secure sessions.
- `APP_URL`, salon `SALON_TIMEZONE` (defaults to `Asia/Karachi`) and `CURRENCY` (defaults to `PKR`).
- A free tier transactional email provider and its API key for verification, reset and confirmation messages. These emails can print to the server console during local development.
- A hosting URL and production environment values for deployment. No payment credentials are needed: Version 1 is pay-at-salon only.
