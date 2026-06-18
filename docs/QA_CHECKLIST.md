# Agorìa — QA Checklist

Run before a demo or a release candidate. Tick each item.

---

## Backend

- [ ] `cd backend && npm install`
- [ ] `npm run prisma:generate`
- [ ] `npm run prisma:migrate` (migrations apply cleanly)
- [ ] `npm run prisma:seed` (seed succeeds; seeded users exist)
- [ ] `npm run build` (compiles with no errors)
- [ ] `npm test` (all Jest suites pass)
- [ ] `npm run start:dev` serves http://localhost:3001 and `GET /api/events` returns JSON

## Frontend

- [ ] `cd frontend && npm install` (use `--legacy-peer-deps` if React 19 peer-deps conflict)
- [ ] `npm run lint` (no errors)
- [ ] `npm run typecheck` (no type errors)
- [ ] `npm run build` (production build succeeds)
- [ ] `npm run dev` serves http://localhost:3000

## Manual User Flows

- [ ] **Register** a new user → lands signed in
- [ ] **Login** with a seeded user (`giuliarossi` / `Password123!`)
- [ ] **Logout** from the profile → returns to signed-out state
- [ ] **Profile** shows identity + reliability summary
- [ ] **Public profile** (`/users/:id`) loads signed in and signed out; **no email shown**
- [ ] **Feed** lists events; cards link to detail
- [ ] **University scope** — signed in, the feed defaults to **My university** (label shows the university); the **All universities** toggle widens results; anonymous defaults to all universities
- [ ] **Registration / settings university** is a **select** (no free text); an event created by a user appears in that university's My-university feed but not another university's
- [ ] **Event detail** loads (info, participants, panels)
- [ ] **Create event** publishes and redirects to the new event
- [ ] **Edit event** (as creator) saves changes
- [ ] **Cancel event** (as creator) sets it CANCELLED (not deleted); join panel hides
- [ ] **Join event** (as another user) updates the count
- [ ] **Leave event** updates the count / promotes a waitlisted user
- [ ] **Waitlist** appears when the event is full
- [ ] **My Events** tabs filter correctly
- [ ] **Created by me** shows events you created; empty state links to Create
- [ ] **Attendance** (creator, past event) marks Attended / No-show
- [ ] **Reliability history** reflects the attendance change

## Visual QA (new sand/taupe theme)

- [ ] App background is **warm sand/taupe**, clearly **not white**
- [ ] Cards are **warm ivory** and clearly stand out from the background
- [ ] Borders are **subtle and warm**, not bright orange
- [ ] Primary buttons are **olive**; terracotta appears only as an accent
- [ ] Text contrast is strong (titles, body, muted text all readable)
- [ ] **Mobile viewport** (~375px) looks correct across pages
- [ ] **Empty states** render (e.g. My Events tabs with no items, profile with no interests)
- [ ] **Loading states** render (skeletons on feed, detail, profile, reliability)
- [ ] **Error states** render with a retry (e.g. stop the backend and reload a page)

### Pages to eyeball for theme readability

- [ ] `/login` · `/register`
- [ ] `/` (feed)
- [ ] `/events/:id` (detail + join/leave panel + attendance panel)
- [ ] `/events/create` · `/events/:id/edit`
- [ ] `/my-events` (incl. Created by me)
- [ ] `/profile` · `/profile/reliability`
- [ ] `/users/:id` (public profile)
