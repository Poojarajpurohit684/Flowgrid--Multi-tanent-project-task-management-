# Flowgrid — Deployment Guide

This guide covers deploying **Flowgrid** to production. The recommended stack is
**Vercel** (application) + a managed **PostgreSQL** database such as **Neon**,
but the steps map to any Node host and any Postgres provider.

---

## 1. Prerequisites

- A Git repository containing this project.
- A **Vercel** account (or any Node 20+ host).
- A managed **PostgreSQL** database — [Neon](https://neon.tech) free tier works well.

---

## 2. Provision the database

1. Create a Postgres project on your provider (e.g. Neon).
2. Copy the **connection string**. It must include SSL, e.g.:

   ```text
   postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
   ```

> **Serverless tip:** use the pooled connection string for the app runtime and
> the direct connection string for migrations.

---

## 3. Configure environment variables

Set the following in your hosting dashboard (Vercel → Project → Settings →
Environment Variables). Never commit real secrets to the repository.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Managed Postgres connection string (pooled). |
| `DIRECT_URL` | ✅ | Direct, unpooled connection string used by Prisma migrations. |
| `AUTH_SECRET` | ✅ | `openssl rand -base64 32`. Rotating it invalidates all sessions. |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public production URL, e.g. `https://flowgrid.app`. Used for invite links. |
| `AUTH_TRUST_HOST` | — | `true` when running behind a proxy. Vercel sets this automatically. |

Apply these to **Production**, **Preview** and **Development** environments as needed.

---

## 4. Apply the database schema

Run migrations against the production database from your own machine before
deploying. Set `DATABASE_URL` to the pooled URL and `DIRECT_URL` to the direct,
unpooled URL. The build does not run migrations.

```bash
npx prisma migrate deploy
```

Do not use `prisma db push` in production; manage schema changes through
migrations.

### Optional one-time demo seed

Only seed demo data if you need it. Set `SEED_DEMO_PASSWORD` in your ignored
local `.env` to a unique password of at least 16 characters, and ensure the
local environment points to the production database. Then enable the guarded
seed for that single run:

```powershell
$env:ALLOW_PRODUCTION_SEED = "true"
try {
  npm run db:seed
} finally {
  Remove-Item Env:ALLOW_PRODUCTION_SEED -ErrorAction SilentlyContinue
}
```

Never commit `.env` or use the default demo password in production.

---

## 5. Deploy the application

### Option A — Vercel (recommended)

1. Import the repository into Vercel.
2. Framework preset is auto-detected as **Next.js**.
3. Build command: `npm run build` (runs `prisma generate && next build`).
4. Install command: `npm install`.
5. Add the environment variables from step 3.
6. Deploy.

### Option B — Any Node host / container

```bash
npm ci
npx prisma generate
npm run build
npm start          # serves on PORT (default 3000)
```

Set `PORT`, `DATABASE_URL`, `AUTH_SECRET` and `NEXT_PUBLIC_APP_URL` in the
environment. Terminate TLS at your proxy/load balancer.

---

## 6. Post-deploy verification

1. **Health:** `https://<your-domain>/api/health` returns JSON with
   `"status":"ok"` and `"database":"connected"`.
2. **Landing page:** open `https://<your-domain>/` — the Flowgrid landing page loads.
3. **Auth:** register a new account, then log in at `/login`.
4. **Tenant flow:** complete `/onboarding`, create a project and a task.
5. **Board:** drag a task between columns — status updates persist after refresh.
6. **Isolation:** confirm a workspace you are not a member of returns 404/403.
7. **Metadata:** the browser tab shows **“Flowgrid — Plan smarter. Work together. Deliver better.”**

---

## 7. Ongoing operations

| Task | Command |
| --- | --- |
| Apply new migrations | `npx prisma migrate deploy` |
| Inspect data | `npm run db:studio` |
| Type-check in CI | `npm run typecheck` |
| Unit tests in CI | `npm test` |
| E2E tests | `npm run test:e2e` |

### Backups

Enable automated daily backups on your Postgres provider. Test a restore at
least once per quarter.

### Secret rotation

Rotate `AUTH_SECRET` to invalidate every active session (all users re-authenticate).
Rotate database credentials in the provider and update `DATABASE_URL`.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `Environment variable not found: DATABASE_URL` | Env var missing at build/runtime | Add it to the host and redeploy. |
| Prisma Client out of date | Client not regenerated after schema change | Ensure build runs `prisma generate`; redeploy. |
| Redirected to `/login` endlessly | `AUTH_SECRET` missing/invalid | Set a valid 32-byte base64 secret. |
| Invite links point to localhost | `NEXT_PUBLIC_APP_URL` not set | Set it to the public URL and redeploy. |
| `P1001: Can't reach database server` | Wrong host / SSL disabled / IP allow-list | Verify connection string and network rules. |

---

## 9. Scale & hardening checklist

- [ ] Managed Postgres with automated backups enabled
- [ ] All secrets in the host’s env store (none in Git)
- [ ] `AUTH_SECRET` is unique per environment
- [ ] HTTPS enforced on the production domain
- [ ] Error monitoring/APM wired up (e.g. Sentry)
- [ ] Database connection pooling enabled for serverless
- [ ] CI runs `typecheck` + `test` before deploy

---

© Flowgrid. Private — all rights reserved.
