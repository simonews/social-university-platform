# Agorìa — Project State (Handoff)

> Purpose of this document: let a new developer (or a new AI session) continue Agorìa
> without reading the full build history. It reflects the project as of Phase 19.

---

## 1. Project Overview

- **App name:** Agorìa
- **Purpose:** a social platform for university students to discover and create
  events (study groups, sports, social), join them, and build a **reliability
  score** based on whether they actually show up.
- **Target users:** university students.
- **Core value proposition:** lower-friction event organization plus a trust signal
  (reliability) that makes "will people actually come?" visible.
- **Current MVP status:** backend MVP complete and unit-tested; frontend covers the
  full event + participation + attendance + reliability + public-profile loop, on a
  warm sand/olive/terracotta light theme. Not yet deployed.

---

## 2. Tech Stack

**Frontend**
- Next.js 15 (App Router) + React 19
- TypeScript (strict, `noUncheckedIndexedAccess`, `isolatedModules`)
- Tailwind CSS v4 (token-based theme in `frontend/src/styles/globals.css`)
- Local design-system components (no UI kit dependency beyond Radix dialog + lucide)
- Auth via React Context (`features/auth/auth-context.tsx`)
- One typed API client (`services/api-client.ts`); no raw fetch in components

**Backend**
- NestJS 11
- Prisma ORM
- PostgreSQL 16
- JWT auth (access token only; 7-day expiry)
- class-validator / class-transformer DTOs
- Jest unit tests (49/49 passing as of the backend MVP)

---

## 3. Architecture Summary

**Frontend layering** (every feature follows it):
`app/<route>/page.tsx` (Server Component, awaits `params`, exports `metadata`)
→ `features/<x>/components/<screen>.tsx` (Client, owns data fetch + state)
→ `services/<x>/<x>-api.ts` (feature API service)
→ `services/api-client.ts` (`api.get/post/patch/...`)
→ `services/auth/token-storage.ts` (localStorage token).
Components never call `fetch` directly.

**API client envelope handling:** the backend wraps success as
`{ success: true, data }` and errors as
`{ success: false, statusCode, message, error? }`. `apiFetch` attaches the Bearer
token, parses the envelope, returns `data`, and throws a typed `ApiError`
(`status`, `code?`, `isNetworkError`, `isUnauthorized`). Screens catch `ApiError`
and branch (e.g. 401 → logout, 404 → not-found).

**Backend module structure:** `auth`, `users`, `tags`, `events`, `participation`,
`reliability` (which also owns the `attendance` controller), plus `prisma` and
`common`. Controllers share the `events` prefix where needed (events / participation
/ attendance) via distinct method+path pairs.

**Auth flow:** register/login return a JWT + user; the frontend stores the token in
localStorage (`quad.accessToken`) and loads the user via `GET /auth/me`. `AuthProvider`
starts in a `loading` state on both server and client (token read only in
`useEffect`) to avoid hydration mismatch.

**Reliability flow:** when a creator marks attendance, the backend updates the
participant's status (ATTENDED/NO_SHOW), recomputes the user's `reliabilityScore`
(ATTENDED +1, NO_SHOW −5, clamped) inside a serializable transaction, and writes a
`ReliabilityHistory` row. The frontend only **reads** the score/history; it never
computes it.

**Event lifecycle:** create (creator auto-joined, status ACTIVE) → edit/cancel
(creator only; cancel sets CANCELLED, never deletes) → participants join/leave
(waitlist when full; promotion on leave) → after the event ends, the creator marks
attendance → reliability updates.

---

## 4. Implemented Backend Features

- **Auth:** register, login (JWT), `GET /auth/me`.
- **Users:** public profile, public interests, update self, self interests.
- **Tags:** search (autocomplete), list, get-or-create.
- **Events:** list (filters/sort/pagination), detail, create, update, cancel.
- **Visibility:** PUBLIC / PRIVATE (private events visible only to the creator;
  unauthorized access returns 404, not 403).
- **Participation:** join / leave, participants list.
- **Waitlist:** automatic when capacity is reached; promotion when a spot frees up.
- **Attendance:** per-participant and bulk marking (creator only, after the event
  ends), attendance summary.
- **Reliability:** score + history reads; score mutation only via attendance.
- **Tests:** Jest unit tests across the backend (49/49 passing).

---

## 5. Implemented Frontend Features

- **Auth:** login / register forms, auth context, `RequireAuth`.
- **Profile** (`/profile`): identity, reliability summary card, "My events" and
  "View public profile" links, interests, logout.
- **Reliability history** (`/profile/reliability`): score, counts, entry timeline.
- **Public profiles** (`/users/:id`): identity, bio, reliability summary + recent
  entries, interests; no private data; partial-failure handling.
- **Events feed** (`/`) and **detail** (`/events/:id`); the feed is
  **university-scoped** — a My university / All universities toggle that defaults to
  the signed-in user's university (anonymous visitors default to all).
- **Controlled university selection:** registration and `/profile/settings` use a
  searchable select over a fixed list of 12 universities (no free text), validated
  server-side; `displayUniversity()` still renders legacy values sensibly.
- **Join / leave / waitlist** (participation panel on the detail page).
- **My Events** (`/my-events`): Upcoming / Past / Joined / Waitlisted / Attended /
  No-show / Cancelled tabs.
- **Created by me** tab (client-side filter by `event.creator.id`).
- **Create / edit / cancel event** (`/events/create`, `/events/:id/edit`; creator
  controls on the detail page).
- **Attendance management** (creator-only panel on the detail page).
- **Theme:** warm sand/taupe background, ivory cards, olive primary CTAs, terracotta
  accents (token-based, light, mobile-first).

---

## 6. Important Frontend Routes

| Route | Description |
| --- | --- |
| `/` | Events feed |
| `/login` | Login |
| `/register` | Register |
| `/profile` | Current user's profile (protected view; CTA if signed out) |
| `/profile/reliability` | Current user's reliability history (protected) |
| `/profile/settings` | Edit profile fields + interests (protected) |
| `/my-events` | Current user's participations + "Created by me" (protected) |
| `/events/:id` | Event detail (join/leave, creator edit/cancel, attendance) |
| `/events/create` | Create event (protected) |
| `/events/:id/edit` | Edit event (creator only) |
| `/users/:id` | Public user profile (public) |

---

## 7. Important Backend Endpoints

All under the `/api` prefix. "Protected" = requires `Authorization: Bearer <token>`.

**Auth**
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (protected)

**Users**
- `GET /api/users` (list)
- `GET /api/users/:id` (public profile)
- `GET /api/users/:id/interests`
- `GET /api/users/:id/reliability`
- `PATCH /api/users/me` (protected)
- `GET /api/users/me/interests` · `PUT /api/users/me/interests` (protected)
- `GET /api/users/me/participations` (protected)
- `GET /api/users/me/reliability` · `GET /api/users/me/reliability/history` (protected)

**Tags**
- `GET /api/tags` · `GET /api/tags/search?q=` · `POST /api/tags`

**Events**
- `GET /api/events` (filters: page, limit, search, university, tag, category, status,
  visibility, creatorId, from, to, sort)
- `GET /api/events/:id`
- `POST /api/events` (protected) · `PATCH /api/events/:id` (creator) ·
  `PATCH /api/events/:id/cancel` (creator)

**Participation**
- `POST /api/events/:id/join` · `POST /api/events/:id/leave` (protected)
- `GET /api/events/:id/participants`

**Attendance** (creator only, after the event ends)
- `POST /api/events/:id/attendance` (bulk)
- `POST /api/events/:eventId/participants/:userId/attendance` (single)
- `GET /api/events/:id/attendance/summary`

**Reliability** — see Users (`/users/:id/reliability`, `/users/me/reliability`,
`/users/me/reliability/history`).

---

## 8. Environment Setup

**Backend env (`backend/.env`, see `.env.example`)**
- `PORT=3001`
- `NODE_ENV=development`
- `CORS_ORIGIN=http://localhost:3000`
- `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/social_university?schema=public"`
- `JWT_SECRET=...` (override locally / in prod; never commit a real secret)
- `JWT_EXPIRES_IN=7d`

**Frontend env (`frontend/.env.local`, see `.env.example`)**
- `NEXT_PUBLIC_API_URL=http://localhost:3001/api`
- `NEXT_PUBLIC_APP_NAME=Agorìa`

**Database (Docker):**
```
docker run --name social-uni-db -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=social_university -p 5432:5432 -d postgres:16
# later: docker start social-uni-db
```

**Run backend:**
```
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev      # http://localhost:3001 (routes under /api)
```

**Run frontend:**
```
cd frontend
npm install            # if React 19 peer-dep conflicts: --legacy-peer-deps
npm run dev            # http://localhost:3000
```

**Seeded credentials** (all use password `Password123!`): `giuliarossi`,
`simonegreco`, `marcobianchi`, `elenaferrari`, `lucamoretti`.

---

## 9. Git / Branch Workflow

- Work on **feature branches** (e.g. `feature/phase-20-...`), not directly on `main`.
- Run git commands from the **repo root**.
- When a change **deletes** files, use `git add -A` so deletions are staged (a plain
  `git add .` can miss removals).
- Open a **PR into `main`**; keep PRs scoped to one phase/feature.
- **Never commit secrets** — keep real values in `.env` / `.env.local` (git-ignored);
  only `.env.example` is committed.

---

## 10. Critical Rules

- **Never send `creatorId` from the frontend.** Ownership comes from the JWT.
- **Never send a `userId` for the acting user.** The acting user is the JWT subject.
- **Backend is the source of truth** for authorization, timing and state.
- **The frontend must not compute the reliability score** — only read it.
- **All API calls go through the API client** (`services/api-client.ts`); **no raw
  `fetch` in components**.
- **Token is in localStorage** (`quad.accessToken`) for the MVP — fine for now, but
  see limitations.
- **The theme must stay token-based** (edit `globals.css` variables; don't hard-code
  colors in components).

---

## 11. Known Limitations

- No refresh tokens (single access token, 7-day expiry).
- Token stored in localStorage (XSS-exposed; acceptable for MVP, revisit for prod).
- No end-to-end tests (backend has unit tests; frontend has none yet).
- Not deployed yet.
- No notifications, no chat, no maps/geolocation, no payments.
- No profile **image upload** (initials avatar only); no admin tools, no following/friends.
- Some frontend lists are capped (My Events fetches the first 50–100; reliability
  history shows the most recent 50) with no "load more" UI.
- The "Created by me" filter is **client-side** (filters the user's participations).
- The public profile shows counts but **does not list the user's events yet**.
- **University scope** filters by the **creator's university** only — no event-level
  university, no campuses, and no nearby-university / distance-radius / geolocation
  features. The controlled list is a fixed 12 universities kept in sync between
  `frontend/src/features/universities/universities.ts` and
  `backend/src/common/universities.ts`.

---

## 12. Suggested Next Work

1. **Final bug fixes** from a full QA pass (see `docs/QA_CHECKLIST.md`).
2. **Deployment** (e.g. backend + managed Postgres; frontend on Vercel) with prod env
   + a stronger JWT secret.
3. **Screenshots / demo recording** (see `docs/DEMO_SCRIPT.md`).
4. **Public user events list** — show a user's upcoming public events on `/users/:id`
   via `GET /api/events?creatorId=:id` + the existing `EventCard`.
5. **Profile image upload** (needs external storage/CDN, public URLs, validation; initials only today).
6. **Cross-university & list growth** — allow events to opt into more than one
   university community, expand the controlled list, and (much later) a real
   University model with campuses / nearby universities.
7. **Notifications / chat** — only much later; out of MVP scope.
