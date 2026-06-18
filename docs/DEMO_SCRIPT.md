# Agorìa — Demo Script

A ~10-minute walkthrough to present Agorìa to a professor. Pair it with
`docs/QA_CHECKLIST.md` before demoing.

---

## Demo Setup

1. **Database running:**
   `docker start social-uni-db` (or the full `docker run` from `docs/PROJECT_STATE.md`).
2. **Backend running:**
   `cd backend && npm run start:dev` → http://localhost:3001 (routes under `/api`).
   Ensure it's migrated and seeded (`npm run prisma:migrate && npm run prisma:seed`).
3. **Frontend running:**
   `cd frontend && npm run dev` → http://localhost:3000.
4. **Seeded users** (password `Password123!` for all): `giuliarossi`, `simonegreco`,
   `marcobianchi`, `elenaferrari`, `lucamoretti`.
5. **Browser:** open http://localhost:3000. Optionally open a second browser /
   incognito window to play a second user for join/leave.
6. **Tip:** mobile viewport (DevTools device toolbar) shows the app at its intended
   mobile-first size.

---

## Demo Flow

1. **Home feed (`/`)** — show the events feed: cards with title, time, location,
   capacity, tags, creator. Mention it reads the live `GET /api/events` (signed out,
   this shows **all universities**).
2. **Login** — sign in as `giuliarossi` / `Password123!`. Note the feed now defaults
   to **My university** (see the "Showing events at …" label); use the **All
   universities** toggle to widen it. Events belong to their creator's university.
3. **Profile (`/profile`)** — show identity, the **reliability score** card with
   counts, and the "View public profile" / "My events" links.
4. **Reliability history (`/profile/reliability`)** — show the score, the
   evaluated/attended/no-show counts, and the timeline of entries with their deltas.
5. **My Events (`/my-events`)** — show the filter tabs, including **Created by me**.
6. **Create an event (`/events/create`)** — fill in title, location, start time,
   capacity, visibility and a tag (show the tag autocomplete + add-new-tag), publish,
   and land on the new event's detail page.
7. **Event detail (`/events/:id`)** — show the event info, the participation panel,
   and (as the creator) the **Manage event** (Edit / Cancel) and **Attendance**
   panels.
8. **Join / leave with a second user** — in the second window, log in as
   `marcobianchi`, open the same event, **Join**, then show the participant count
   updating; optionally **Leave**. (If full, show the **waitlist** behavior.)
9. **Public profile (`/users/:id`)** — from the event detail, click a participant or
   the creator to open their public profile (reliability summary + interests, no
   email).
10. **Creator edit / cancel** — back as `giuliarossi`, open **Edit** to change a
    detail and save; then show the **Cancel** confirmation flow (don't necessarily
    confirm, or use a throwaway event).
11. **Attendance + reliability** — using a **past/seeded event** you created, open the
    Attendance panel and mark a participant **Attended** / **No-show**; then open that
    user's reliability history to show the score/entry updated.

---

## What to Emphasize

- **Backend architecture:** modular NestJS (auth, users, tags, events, participation,
  reliability/attendance), Prisma + PostgreSQL, a consistent `{ success, data }`
  response envelope, and DTO validation.
- **Auth:** JWT, protected vs public routes, ownership derived from the token (the
  frontend never sends `creatorId`/`userId`).
- **Event lifecycle:** create → edit/cancel → join/leave → attendance → reliability.
- **Participation & waitlist:** capacity handling and automatic promotion.
- **Reliability system:** score computed **only** on the backend (ATTENDED +1,
  NO_SHOW −5, clamped) inside a serializable transaction, with a full history.
- **Frontend integration:** typed API client, feature/service layering, no raw fetch,
  consistent loading/error/empty states.
- **Workflow:** AI-assisted but **structured** — phase-by-phase specs, completion
  reports, and a backend that stays the source of truth.
- **Tests:** backend Jest unit tests (49/49 passing).

---

## Fallback Demo Notes

- **Attendance needs a past event.** The create/edit forms intentionally reject a
  past start time, so you can't make a "just-ended" event live. Options:
  - Use a **seeded past event** you own to demo marking attendance, **or**
  - Open the Attendance panel on an upcoming event and **explain the backend rule**
    ("attendance can only be confirmed after the event ends") while showing the
    disabled buttons + the note — the UI state itself demonstrates the rule.
- **No second user handy?** Skip step 8 and narrate join/leave/waitlist from the
  participation panel; the reliability demo (step 11) can use seeded history.
- **If something errors live,** the app shows explicit error states with retry — that
  itself is worth pointing out as deliberate UX.
