# Agorìa — Deployment Guide

A practical plan for putting the MVP online. Nothing here is executed automatically —
follow it when you're ready to deploy.

## Recommended architecture

- **Frontend** (Next.js 15) → **Vercel**
- **Backend** (NestJS) → **Render** or **Railway**
- **Database** (PostgreSQL 16) → managed Postgres on the same backend platform
  (Render PostgreSQL / Railway Postgres) so the backend and DB share a network.

The two apps live in one repo (`frontend/` and `backend/`), so each platform must be
pointed at the correct **root directory**.

---

## Frontend deployment (Vercel)

1. Push the repo to GitHub and import it in Vercel ("New Project").
2. **Root Directory:** `frontend`.
3. Framework preset: **Next.js** (auto-detected). Defaults are correct:
   - Build command: `npm run build`
   - Install command: `npm install`
   - Output: handled by the Next.js preset (no manual output dir).
4. **Environment variables** (Project → Settings → Environment Variables):
   - `NEXT_PUBLIC_API_URL` = the deployed backend URL **including `/api`**, e.g.
     `https://agoria-api.onrender.com/api`.
   - (The app name is fixed in code as "Agorìa"; no env var is needed for it.)
5. Deploy. Note the resulting frontend URL (e.g. `https://agoria.vercel.app`) — the
   backend's `CORS_ORIGIN` must match it.

> Re-deploy the frontend after the backend URL is known, so `NEXT_PUBLIC_API_URL`
> points at the live API.

---

## Backend deployment (Render or Railway)

1. New **Web Service** from the same GitHub repo.
2. **Root Directory:** `backend`.
3. Commands:
   - Install: `npm install` (a `postinstall` runs `prisma generate` automatically).
   - Build: `npm run build`
   - Start: `npm run start:prod` (runs `node dist/main.js`).
4. **Environment variables:**
   - `DATABASE_URL` = the managed Postgres connection string (see below).
   - `JWT_SECRET` = a long, random secret (do **not** reuse the dev value).
   - `JWT_EXPIRES_IN` = `7d` (or your preference).
   - `CORS_ORIGIN` = the deployed frontend URL (e.g. `https://agoria.vercel.app`),
     no trailing slash.
   - `NODE_ENV` = `production`.
   - `PORT` — most platforms inject this automatically; the app reads `process.env.PORT`.
5. **Run migrations on deploy.** Add a release/pre-deploy command (or run once via the
   platform shell):
   - `npx prisma migrate deploy`
   This applies committed migrations without prompting (unlike `migrate dev`).
6. Deploy and note the backend URL; put it (with `/api`) into the frontend's
   `NEXT_PUBLIC_API_URL`.

---

## Database (managed PostgreSQL)

1. Create a managed PostgreSQL 16 instance on the backend platform.
2. Copy its connection string into the backend's `DATABASE_URL` (it usually already
   includes SSL params; keep them).
3. Apply the schema: `npx prisma migrate deploy` (from the backend, with `DATABASE_URL`
   set).
4. **Seed only for a demo environment** (it creates demo users/events):
   `npm run prisma:seed`. Do **not** seed a real production database.

---

## Production warnings

- Use a **strong, unique `JWT_SECRET`** (e.g. 32+ random bytes). Never ship the dev
  default.
- **Never commit `.env`.** Set secrets only in the platform dashboards. Only
  `.env.example` files are committed.
- Configure **CORS** precisely: `CORS_ORIGIN` must equal the exact frontend origin, or
  browser requests will be blocked.
- The auth token is currently stored in **localStorage** — acceptable for the MVP, but
  for production consider httpOnly cookies + refresh tokens to reduce XSS exposure.
- Only `NEXT_PUBLIC_*` values are exposed to the browser — keep all real secrets in the
  **backend** env, never in frontend env vars.
- After deploy, hit a health route (e.g. `GET https://<backend>/api/events`) to confirm
  the API and DB are reachable before demoing.

---

## Post-deploy QA

Run through these against the live URLs (see also `docs/QA_CHECKLIST.md`):

- register a new account, then log in;
- browse the events feed;
- create an event;
- join an event (ideally with a second account);
- open your profile and `/profile/reliability`;
- open a public profile at `/users/:id`;
- confirm reliability shows;
- if a past/seeded event exists, mark attendance and confirm the reliability update.

---

## Not in scope yet

CI/CD pipelines, custom domains, image/CDN storage, log aggregation and monitoring are
intentionally out of scope for this MVP and can be added later.
