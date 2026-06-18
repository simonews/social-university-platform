# Agorìa

**Agorìa** is a social platform for university students to discover and create events,
join communities and study groups, organize sports activities, and build a
reliability score through tags and shared interests. (Working title during early
development: "Quad" — the repository and package names are unchanged.)

> **Status — Phase 21: University scope.** The event feed is now scoped to the
> signed-in user's **university community** by default, with a **My university / All
> universities** toggle (anonymous visitors default to all universities). Events are
> scoped by their **creator's university** — no event-level field was added — and the
> feed filters on the backend via `GET /api/events?scope=my-university|all`. University
> is now a **controlled selection** (12 supported universities) in registration and
> profile settings, validated server-side against an allowed list so filtering stays
> reliable; legacy/free-text values still display sensibly. No maps, geolocation or
> distance radius. The previous phases' branding (**Agorìa**), profile settings,
> public profiles, reliability, attendance and the full event lifecycle are unchanged.
> The backend MVP (Phases 1–9) is complete and tested.

## Documentation

Handoff and demo docs live in [`docs/`](./docs):

- [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md) — full project state: stack,
  architecture, routes, endpoints, env setup, critical rules, limitations and next
  work. Start here to continue the project in a fresh session.
- [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md) — a ~10-minute walkthrough for
  presenting Agorìa to a professor.
- [`docs/QA_CHECKLIST.md`](./docs/QA_CHECKLIST.md) — practical pre-demo / release QA
  checklist (backend, frontend, manual flows, visual).
- [`docs/DEPLOYMENT_GUIDE.md`](./docs/DEPLOYMENT_GUIDE.md) — how to deploy (Vercel +
  Render/Railway + managed Postgres): env vars, production warnings and post-deploy QA.

## Tech stack

**Frontend**

- [Next.js 15](https://nextjs.org/) (App Router) + React 19
- TypeScript (strict)
- Tailwind CSS v4 (CSS-first configuration)
- shadcn/ui conventions (owned, in-repo components) + Radix primitives
- Motion (formerly Framer Motion) for animation
- ESLint + Prettier

**Backend**

- [NestJS 11](https://nestjs.com/) + TypeScript (strict)
- Prisma ORM
- PostgreSQL
- JWT auth (`@nestjs/jwt`) + bcrypt password hashing
- ESLint (flat config) + Prettier

**Infrastructure (future)**

- Vercel — frontend
- Railway — backend + PostgreSQL

## Repository layout

This is **not** a monorepo. `frontend/` and `backend/` are two fully
independent applications, each with its own dependencies, tooling, and
lifecycle. They communicate only over HTTP.

```
social-university-platform/
├── frontend/                     # Next.js 15 application
│   ├── src/
│   │   ├── app/                  # App Router: layouts + pages
│   │   │   ├── events/[id]/      #   Event Detail (dynamic route)
│   │   │   ├── events/create/    #   Create Event
│   │   │   └── profile/          #   Profile
│   │   ├── components/
│   │   │   ├── ui/               # Primitives: button, card, input
│   │   │   ├── common/           # Composite: modal, tag-pill
│   │   │   └── layout/           # app-shell, bottom-navigation, page-container
│   │   ├── features/             # Feature-first modules (events, profile)
│   │   ├── hooks/                # Reusable React hooks
│   │   ├── services/             # API client (typed fetch wrapper)
│   │   ├── lib/                  # utils (cn), env, constants
│   │   ├── styles/               # globals.css — design tokens
│   │   └── types/                # Shared cross-cutting types
│   ├── components.json           # shadcn/ui config
│   └── ...config files
│
└── backend/                      # NestJS 11 application
    ├── src/
    │   ├── main.ts               # Bootstrap: prefix, validation, CORS
    │   ├── app.module.ts         # Root module
    │   ├── common/               # Global exception filter + module
    │   ├── prisma/               # PrismaService + global PrismaModule
    │   ├── auth/                 # Feature module skeletons
    │   ├── users/                #   (module + empty controller + service)
    │   ├── events/
    │   ├── tags/
    │   ├── participation/
    │   └── reliability/
    ├── prisma/
    │   ├── schema.prisma         # Full MVP schema: 7 models, 5 enums
    │   ├── migrations/           # SQL migrations (init)
    │   └── seed.ts               # Realistic mock dataset
    └── ...config files
```

## Architecture

### Frontend

- **App Router** with a single root layout that mounts an `AppShell`
  (scrollable content area + fixed bottom navigation), so every page inherits
  the mobile-first frame.
- **Feature-first organization.** Domain code lives under `features/<domain>/`
  (`types`, `mock`, `components`). Pages in `app/` stay thin and compose
  feature components. This keeps the structure scalable as real features land.
- **Layered UI.** `components/ui` holds low-level primitives, `components/common`
  holds composites built from them (e.g. the animated `Modal`), and
  `components/layout` holds structural pieces.
- **Design tokens** are defined once in `styles/globals.css` as CSS variables
  and mapped to Tailwind v4 theme tokens (`@theme inline`). Components reference
  semantic tokens (`bg-card`, `text-muted-foreground`, `bg-primary`) rather
  than raw hex, so theming is centralized.
- **`services/api-client.ts`** is the single typed entry point for talking to
  the backend. Feature data services will build on it in later phases.

### Backend

- **Modular structure.** Each domain is a NestJS module. In this phase the
  controllers and services are intentionally empty skeletons (no routes, no
  logic).
- **`PrismaModule` is global**, exposing a single `PrismaService` that connects
  on startup and disconnects on shutdown — injectable anywhere without
  re-importing.
- **Global validation pipeline** (`ValidationPipe` with `whitelist`,
  `forbidNonWhitelisted`, `transform`) is configured in `main.ts`.
- **Global exception handling** (`AllExceptionsFilter`) returns a consistent
  JSON error envelope and is registered via DI in `CommonModule`.
- **Configuration** is read through `@nestjs/config` (`ConfigModule` is global).

## Prerequisites

- **Node.js 20+** (LTS recommended)
- **PostgreSQL 14+** running locally (or a connection string to a remote DB)
- npm (examples use npm; pnpm/yarn/bun work too)

## Setup

The two apps are installed and run independently.

### Frontend

```bash
cd frontend
npm install                       # if peer-dep conflicts on React 19, add --legacy-peer-deps
cp .env.example .env.local        # Windows PowerShell: copy .env.example .env.local
```

`.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Backend

```bash
cd backend
npm install                       # runs `prisma generate` automatically (postinstall)
cp .env.example .env              # Windows PowerShell: copy .env.example .env
```

Edit `.env` and point `DATABASE_URL` at your PostgreSQL instance:

```
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/social_university?schema=public"
JWT_SECRET=change_me_dev_secret_override_in_production
JWT_EXPIRES_IN=7d
```

`JWT_SECRET` is required for auth; set a strong, unique value (never commit a
real secret). `JWT_EXPIRES_IN` accepts values like `7d`, `12h`, `3600s`.

Then generate the Prisma client (also runs on install):

```bash
npm run prisma:generate
```

Apply the initial migration (creates all tables, enums, indexes):

```bash
npm run prisma:migrate
```

Seed the database with realistic mock data (5 users, 8 tags, 6 events,
participations, interests, reliability history):

```bash
npm run prisma:seed
```

> The seed is idempotent: it wipes all tables and recreates the dataset, so it
> can be re-run at any time to reset local data.

## Run

Use two terminals.

**Backend** (http://localhost:3001, routes under `/api`):

```bash
cd backend
npm run start:dev
```

**Frontend** (http://localhost:3000):

```bash
cd frontend
npm run dev
```

## Authentication (frontend)

Phase 10 wires the frontend to the backend auth endpoints. The flow:

1. **Login / register** (`/login`, `/register`) post to `/auth/login` or
   `/auth/register`. On success the backend returns `{ user, accessToken }`.
2. The **access token** is stored in `localStorage` and mirrored in memory; the
   API client (`src/services/api-client.ts`) automatically attaches it as
   `Authorization: Bearer <token>` on every request and unwraps the
   `{ success, data }` envelope, throwing a typed `ApiError` on failure.
3. The **auth context** (`src/features/auth/auth-context.tsx`) hydrates the
   session on load by calling `/auth/me`; an expired/invalid token is cleared
   automatically. It exposes `user`, `token`, `isAuthenticated`, `isLoading`,
   `login()`, `register()`, `logout()` and `refreshMe()` via the `useAuth()` hook.
4. **/profile** shows the authenticated user (display name, university/course,
   reliability score, interests) with a logout button, or a sign-in CTA when
   signed out. `RequireAuth` / `useRequireAuth` are available to protect future
   pages.

**Token storage limitation.** For the MVP the access token lives in
`localStorage`, which is readable by any script on the page and therefore exposed
to XSS. This is acceptable for development; a production build should move to
httpOnly cookies (and likely short-lived access tokens plus refresh tokens).

**Try it.** Start the backend (seeded) and the frontend, then log in with any
seeded account — they all use the password **`Password123!`** (e.g. username
`giuliarossi`). Ensure `NEXT_PUBLIC_API_URL` points at the backend
(`http://localhost:3001/api`) and the backend `CORS_ORIGIN` allows
`http://localhost:3000`.

## Events feed (frontend)

Phase 11 connects the home feed and event detail to the backend (read-only),
replacing the previous mock events.

- **Feed** (`/`): `EventsFeed` calls `GET /api/events` via the API client and
  renders event cards with title, date/time (Italian format), location, creator,
  tags, participant count and available spots; PRIVATE events show a badge. It has
  loading, error (with retry) and empty states, plus a debounced search box and an
  upcoming/recent/popular sort.
- **Detail** (`/events/:id`): `EventDetailScreen` calls `GET /api/events/:id` and
  shows the full event (description, time window, creator, tags, participants
  preview, visibility and status). A missing or inaccessible event (the backend
  returns 404 for PRIVATE events you don't own) renders a generic "not found".
- **Auth interaction:** the API client attaches the stored token automatically, so
  a logged-in user additionally sees their own PRIVATE events in the feed and can
  open them; logged-out users see only PUBLIC events. No extra frontend
  authorization logic is applied beyond rendering what the backend returns.
- **University scope (Phase 21):** signed-in users default to their own university
  community via a **My university / All universities** toggle, which calls
  `GET /api/events?scope=my-university` or `?scope=all`. The feed shows a small
  label ("Showing events at &lt;university&gt;" / "Showing events from all
  universities"). Events are scoped by their **creator's university** (no event-level
  field), filtered on the backend. Anonymous visitors default to All universities.
  The My-university empty state reads "No events at your university yet." with a
  Create CTA; All-universities keeps the generic empty state.

This phase is **read-only**: creating events and joining/leaving are not wired up
yet. The backend must be running and seeded (see *Run*).

## Event participation (frontend)

Phase 12 lets authenticated users join and leave events from the event detail
page.

- **Action panel:** the event detail page renders a participation panel showing
  the live participant count and available spots. Signed-out users see a "Log in
  to join" CTA linking to /login; signed-in users see their current status and the
  relevant action.
- **Status & actions:** the panel infers the user's status for the event from
  `GET /api/users/me/participations`. Not participating / CANCELLED → a **Join**
  button; JOINED → "You're going" + **Leave**; WAITLISTED → "On the waitlist"
  (with position after joining) + **Leave**; ATTENDED / NO_SHOW → a read-only
  history note.
- **Join/leave flow:** Join calls `POST /api/events/:id/join` (the backend returns
  JOINED or, when full, WAITLISTED with a position); Leave calls
  `POST /api/events/:id/leave` (a freed spot promotes the next waitlisted user).
  After either action the event detail is refetched in place (no full reload), so
  the count, available spots and participant preview update. Backend errors are
  the source of truth: 409 (already joined / on the waitlist / in history), 400
  (event not open / already started) and network errors are shown inline; a 401
  clears the stale session and reverts to the CTA.

**Limitation:** there is no per-event status endpoint, so the panel infers status
by scanning the user's participations (first 100). Attendance management, event
creation and editing are not part of this phase.

## My Events (frontend)

Phase 13 adds a dedicated page for the current user's participations.

- **Page** (`/my-events`): lists the user's participations from
  `GET /api/users/me/participations`. Signed-out users see a login/register CTA
  (the protected endpoint is never called); signed-in users see filter tabs —
  Upcoming, Past, Joined, Waitlisted, Attended, No-show, Cancelled — mapped to the
  endpoint's `upcoming` / `status` params, with loading, error (retry) and empty
  states. A **"Created by me"** tab (Phase 17) lists events the user created — a
  client-side filter over their participations by `event.creator.id === user.id`
  (creators are auto-joined, so their events appear there); its empty state links to
  `/events/create`. No `creatorId` is sent to the backend.
- **Cards:** each participation shows its status badge (Joined / Waitlisted /
  Attended / No-show / Cancelled), the event title, date/time, location, creator,
  tags, visibility, and the event status when not active; the whole card links to
  the event detail page.
- **Profile link:** the profile page has a "My events" card linking to /my-events.

**Limitations:** Upcoming/Past are purely time-based, so a cancelled future event
appears under Upcoming with a "Cancelled" badge. The list shows the first 50 per
filter (no pagination UI yet).

## Event creation (frontend)

Phase 14 wires the /events/create form to the backend.

- **Auth-gated:** signed-out users see a login/register CTA; the form is shown only
  to authenticated users, and the creator is taken from the JWT (no creatorId is
  ever sent).
- **Fields:** title and location (required), start date/time (required, must be
  future); optional description, end time, max participants, visibility
  (Public/Private) and tags. Coordinates are not collected. Validation mirrors the
  backend (title 3–80, location 2–120, capacity 1–500, end after start).
- **Tags:** the tag box autocompletes against `GET /api/tags/search` (after 2+
  characters); selecting a result adds an existing tag (sent as `tagIds`), and a
  typed tag with no match is added inline and sent via `newTags` (category OTHER).
  Duplicates are removed.
- **Submit:** the local datetime inputs are converted to ISO, the payload is sent to
  `POST /api/events`, and on success the app redirects to the new event's detail
  page (where the creator is already JOINED). Backend validation (400) is shown
  inline; a 401 clears the session and reverts to the CTA.

**Limitation:** new tags always use category OTHER (no category picker). No
coordinates/map, no image upload, no draft saving.

## Event editing & cancellation (frontend)

Phase 15 lets an event's creator edit or cancel it.

- **Creator-only controls:** on the event detail page, when
  `useAuth().user.id === event.creator.id` and the event is still active, a "Manage
  event" panel shows **Edit** and **Cancel** (these are UI-only checks — the backend
  authorizes every mutation and returns 403 otherwise).
- **Edit** (`/events/:id/edit`): a protected page that loads the event, shows a
  login CTA if signed out and a "not allowed" message if you aren't the creator, and
  otherwise renders the create form prefilled with the event's data. Saving sends
  `PATCH /api/events/:id` (all editable fields; emptied optional fields are cleared,
  tags are replaced) and redirects back to the event. The create and edit forms
  share a single `EventForm` component (fields, validation, tag autocomplete).
- **Cancel:** an inline confirm; confirming sends `PATCH /api/events/:id/cancel`,
  then the detail refetches and shows the event as cancelled. The event is never
  deleted.
- **After cancellation:** the join/leave panel is replaced by a "cancelled" note
  (the backend rejects joining/leaving non-active events) and the creator controls
  disappear. Errors are surfaced inline: 400 (e.g. can't edit/cancel a
  cancelled/completed event), 403 (not the creator), 404 (not found), and a 401
  clears the session.

**Limitation:** editing requires a future start time (the backend rejects a past
start), so editing an event after it has started needs the start moved forward. New
tags still use category OTHER; no coordinates/map or image upload.

## Attendance management (frontend)

Phase 16 lets an event's creator confirm who showed up.

- **Creator-only:** on the event detail page, when
  `useAuth().user.id === event.creator.id` and the event isn't cancelled, an
  "Attendance" panel appears (a UI-only check — the summary and every mark are
  authorized server-side and return 403 otherwise).
- **Roster:** loads `GET /api/events/:id/attendance/summary` and lists participants
  grouped by JOINED (awaiting), ATTENDED, NO_SHOW, WAITLISTED and CANCELLED. Only
  non-empty groups are shown; each row has an initials avatar, display name and
  username.
- **Marking:** only JOINED participants are actionable — "✓" marks ATTENDED and "✕"
  marks NO_SHOW via `POST /api/events/:eventId/participants/:userId/attendance`
  (`{ "status": ... }`). Already-final participants show a status badge instead;
  waitlisted/cancelled rows are read-only. After a mark the roster refetches in
  place and a small "Reliability updated" note appears. A no-show frees a spot, so
  the event detail's counts refresh too.
- **Timing:** the backend only allows marking after the event's end (or its start,
  if there's no end time). Until then the buttons are disabled and a note shows when
  attendance opens. Errors are surfaced inline: 409 (window not open / already
  marked / event cancelled), 403 (not the creator), 400 (not a participant), and a
  401 clears the session.

**Limitation:** marking is one participant at a time (no bulk "mark all" button,
though the bulk endpoint is wired in the service). There is no reliability-history
view yet, and no QR or geolocation check-in.

## Reliability (frontend)

Phase 17 makes the reliability score visible (the score itself is always computed
server-side).

- **Profile:** a concise reliability card shows the score with a meter, the counts
  (evaluated / attended / no-shows) from `GET /api/users/me/reliability`, and a link
  to the history page. If the stats fail to load, the score still shows (from
  `/auth/me`) with a retry.
- **History page** (`/profile/reliability`, protected): loads
  `GET /api/users/me/reliability` and `GET /api/users/me/reliability/history` and
  shows summary cards plus a timeline of entries. Each entry has an action label
  ("Attended event", "No-show", "Cancelled early/late", "Organizer bonus", "Manual
  adjustment"), the score delta (green/up for positive, red/down for negative), the
  reason, the event title (when present) and the date. Signed-out users get a
  login/register CTA; loading, error (retry) and empty states are handled, and a
  stale 401 clears the session.

The service also exposes `getUserReliability(userId)` for `GET
/api/users/:id/reliability` (public), ready for a future public-profile view.

**Limitations:** the history page shows the most recent 50 entries (no pagination
UI / "load more" yet), and there is no chart. The score is never recomputed on the
client.

## Public user profiles (frontend)

Phase 18 adds read-only public profiles for any user.

- **Route** (`/users/:id`): a public page (viewable signed-in or signed-out) that
  loads three endpoints independently — `GET /api/users/:id` (identity, bio,
  created/joined counts), `GET /api/users/:id/interests` (interest tags) and
  `GET /api/users/:id/reliability` (score, counts, recent history). It shows display
  name, @username, avatar initials, university/course, bio, the reliability summary
  (with up to six recent entries, or "No reliability history yet.") and interests
  (or a small empty state). If it's your own profile, a link to `/profile` is shown.
- **Privacy:** only public fields are typed and rendered — **never email or
  passwordHash**, and there are no edit controls.
- **Error handling:** a 404 shows a "User not found" state; other errors show a
  retry. Interests and reliability fail **independently** — if one fails the rest of
  the profile still renders with an inline retry for the failed section.
- **Clickable users:** the event detail page's creator and its participants preview
  link to `/users/:id` (mandatory), as do the rows in the attendance panel. Feed and
  My-Events cards intentionally do **not** link the creator name, because the whole
  card is already a link to the event and nesting anchors is invalid HTML.

## Profile settings & interests (frontend)

Phase 20 adds an authenticated settings screen at `/profile/settings` (linked from a
"Settings" card on the profile).

- **Profile fields:** edit display name, university, course and bio via
  `PATCH /api/users/me` (username is shown read-only; email, password and reliability
  are never editable). Validation mirrors the backend; on success the auth context is
  refreshed so the profile reflects the change.
- **Interests:** load `GET /api/users/me/interests`, then search existing tags, add
  them, create a new tag if there's no match (get-or-create via `POST /api/tags`,
  category `OTHER`) or remove one, and save the whole set with
  `PUT /api/users/me/interests`. The profile and public profile show the updated
  interests after refetch. No `userId` is ever sent.
- **Avatar:** still initials only — real image upload is intentionally out of scope
  (it needs external storage, public URLs, validation and security).

## Available scripts

**Frontend**

| Script | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Lint with ESLint |
| `npm run format` | Format with Prettier |
| `npm run typecheck` | Type-check without emitting |

**Backend**

| Script | Description |
| --- | --- |
| `npm run start:dev` | Start in watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled app |
| `npm run lint` | Lint with ESLint |
| `npm run format` | Format with Prettier |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:migrate` | Create/apply a dev migration |
| `npm run prisma:seed` | Reset and seed the database with mock data |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm test` | Run the Jest unit/service test suite |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run test:cov` | Run Jest with a coverage report |
| `npm run test:normalize` | Standalone tag-normalization check (no Jest needed) |

## Testing

The backend uses **Jest** (via `ts-jest`) for unit and service-level tests. Run
them from `backend/`:

```bash
cd backend
npm install      # first time only (postinstall also generates the Prisma client)
npm test         # run the suite
npm run test:cov # with a coverage report
```

Tests transpile in `isolatedModules` mode for speed, so **`npm run build` remains
the type-check gate** — run it alongside the tests in CI.

**Strategy.** The suite targets the critical business logic rather than aiming for
exhaustive coverage:

- **Pure unit tests** for framework-free utilities — `normalizeTagName` and the
  pagination helper.
- **DTO / validation tests** that drive `class-validator` and the Nest
  `ValidationPipe` directly: password strength, and that unknown body fields such
  as `creatorId` (events) or `userId` (participation) are rejected.
- **Service tests** that instantiate a service with a mocked `PrismaService`
  (`test/prisma-mock.ts`). The mock implements both `$transaction` forms the code
  uses (interactive `fn(tx)` and batch `[…]`), so join / waitlist / promotion and
  the all-or-nothing attendance transaction are exercised without a database.

Spec files live next to the code they cover (`*.spec.ts`) and are excluded from
the production build via `tsconfig.build.json`.

**Testing attendance without a past event.** Event creation deliberately rejects
a `startTime` in the past (`POST /api/events` → **400**), while confirming
attendance is only allowed **after** an event has ended — two rules that look
like they conflict when testing by hand. They don't: the reliability service
tests construct an already-ended event through the mocked Prisma client, so no
past event is ever created via the public API. Against a real database, use a
**seeded `COMPLETED` event** (see `prisma/seed.ts`) or create a near-future event
and let its `startTime` pass before confirming — never relax the future-only
validation just to make attendance testable.

## Database schema

Defined in `backend/prisma/schema.prisma` (PostgreSQL). All primary keys are
UUIDs stored as native `uuid` columns.

### Models

| Model | Purpose |
| --- | --- |
| `User` | Student profile. `reliabilityScore` (default `100`) is denormalized for fast reads; every change must also append to `ReliabilityHistory`. |
| `Event` | An event created by a user. Stores only the **event's** location (`locationName` + optional coordinates) — user location tracking is out of scope. `maxParticipants = null` means unlimited. |
| `EventParticipant` | One row per `(event, user)` (unique constraint). Status transitions (`JOINED → ATTENDED / NO_SHOW / CANCELLED / WAITLISTED`) update the row in place. |
| `Tag` | Dynamic, user-generated. `name` keeps the display form; `normalizedName` (unique) is the canonical deduplicated form (`"Analisi 2"` / `"ANALISI_2"` → `analisi2`). `usageCount` is denormalized for "popular tags" queries. `createdById` is optional (system tags / deleted creators). |
| `EventTag` | Event ↔ Tag many-to-many, composite PK `(eventId, tagId)`. |
| `UserInterest` | User ↔ Tag many-to-many (a user's interests), composite PK `(userId, tagId)`. |
| `ReliabilityHistory` | Append-only audit trail of score changes (`action`, `scoreDelta`, optional `reason`). `eventId` is optional and survives event deletion (`SET NULL`). |

### Enums

`EventVisibility` (PUBLIC, PRIVATE) · `EventStatus` (DRAFT, ACTIVE, CANCELLED,
COMPLETED) · `ParticipationStatus` (JOINED, WAITLISTED, CANCELLED, ATTENDED,
NO_SHOW) · `TagCategory` (STUDY, SPORT, SOCIAL, GAMING, TECH, OTHER) ·
`ReliabilityAction` (ATTENDED_EVENT, CANCELLED_EARLY, CANCELLED_LATE, NO_SHOW,
ORGANIZER_BONUS, MANUAL_ADJUSTMENT)

### Relations at a glance

```
User 1──n Event (creator)          Event n──n Tag   (via EventTag)
User n──n Event (EventParticipant) User  n──n Tag   (via UserInterest)
User 1──n ReliabilityHistory       Event 1──n ReliabilityHistory (optional)
User 1──n Tag (createdBy, optional)
```

### Design decisions

- **Two denormalized counters** (`User.reliabilityScore`, `Tag.usageCount`)
  trade write-side bookkeeping for cheap, frequent reads. Both have an
  authoritative source to rebuild from (history table / join-table counts).
- **Explicit join tables** (instead of Prisma implicit M2M) because both
  carry metadata (`createdAt`) and `EventParticipant` carries a status
  lifecycle.
- **Tag normalization lives in service logic** (later phase). The DB only
  enforces uniqueness of `normalizedName`.
- **Delete behaviors:** user deletion cascades to their events,
  participations, interests and history; event deletion cascades to
  participations/tags links but **preserves** reliability history
  (`SET NULL`); tag creator deletion preserves the tag (`SET NULL`).
- **Indexes** target the MVP's hot queries: feeds (`startTime`, `status`,
  `visibility`, `createdAt`), discovery by tag (`EventTag.tagId`,
  `UserInterest.tagId`), per-user lookups (`EventParticipant.userId`,
  `ReliabilityHistory(userId, createdAt)`), and popular tags
  (`Tag.usageCount`). Unique constraints already provide the indexes for
  `email`, `username`, `normalizedName`, and `(eventId, userId)`.

### Database commands

```bash
cd backend
npm run prisma:generate   # (re)generate the Prisma client
npm run prisma:migrate    # apply migrations (dev) / create new ones
npm run prisma:seed       # reset + insert the mock dataset
npm run prisma:studio     # browse data in Prisma Studio
```

## API

Base URL: `http://localhost:3001/api`. Every endpoint returns a consistent
envelope.

Success (`ResponseInterceptor`):

```json
{ "success": true, "data": { } }
```

Error (`AllExceptionsFilter`):

```json
{
  "success": false,
  "statusCode": 404,
  "timestamp": "2026-06-10T08:00:00.000Z",
  "path": "/api/users/...",
  "message": "User ... not found"
}
```

Paginated list endpoints put the rows and metadata inside `data`:

```json
{ "success": true, "data": { "items": [], "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } } }
```

### Authentication

JWT Bearer auth. Register or log in to obtain an `accessToken`, then send it on
protected routes:

```
Authorization: Bearer <accessToken>
```

The JWT payload carries `sub` (user id), `username` and `email`, and expires per
`JWT_EXPIRES_IN`. Passwords are hashed with bcrypt and never returned.

| Method & path | Description |
| --- | --- |
| `POST /api/auth/register` | Create an account. Body: `email`, `username`, `displayName`, `password`, `university`, `course?`. Returns `{ user, accessToken }`. Duplicate email/username → 409. |
| `POST /api/auth/login` | Body: `emailOrUsername`, `password`. Returns `{ user, accessToken }`. Invalid credentials → 401 (generic, never reveals whether the account exists). |
| `GET /api/auth/me` | **Protected.** The current user's self profile (incl. `email` and interests). |

`password` must be 8–128 chars with at least one uppercase, one lowercase and
one digit. `username` is 3–30 chars of letters, numbers, `_` or `.`.

**Seeded users** all share the development password **`Password123!`** (set,
hashed, by the seed). For example, log in as Giulia:

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"emailOrUsername":"giuliarossi","password":"Password123!"}'

# then call a protected route with the returned token
curl http://localhost:3001/api/auth/me -H "Authorization: Bearer <accessToken>"
```

### Users

`GET` routes are public. Self-mutations are authenticated via `/me` (the token
identifies the user). The old `PATCH /users/:id` and `PUT /users/:id/interests`
dev endpoints were **removed** in Phase 5.

| Method & path | Description |
| --- | --- |
| `GET /api/users` | Paginated users. Query: `page`, `limit`, `university`, `search` (matches username / displayName / course). Never returns `email`. |
| `GET /api/users/:id` | Public profile + interests (tags), `createdEventsCount`, `joinedEventsCount`. |
| `GET /api/users/:id/interests` | A user's interest tags (public). |
| `PATCH /api/users/me` | **Protected.** Update own profile. Editable: `displayName`, `avatarUrl`, `bio`, `university`, `course`. Sending `id`/`email`/`username`/`reliabilityScore` is rejected. |
| `GET /api/users/me/interests` | **Protected.** Current user's interest tags. |
| `PUT /api/users/me/interests` | **Protected.** Replace own interests with `{ "tagIds": ["uuid", ...] }` (empty array clears). |

Examples:

```bash
curl "http://localhost:3001/api/users?search=giulia&limit=10"

# update own profile (token from login)
curl -X PATCH http://localhost:3001/api/users/me \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"bio":"Updated bio","course":"Computer Science"}'

# replace own interests
curl -X PUT http://localhost:3001/api/users/me/interests \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"tagIds":["<tag-uuid-1>","<tag-uuid-2>"]}'
```

### Tags

| Method & path | Description |
| --- | --- |
| `GET /api/tags` | Paginated tags. Query: `page`, `limit`, `category`, `search`, `sort` = `popular` \| `recent` \| `alphabetical` (default `popular`). |
| `GET /api/tags/search?q=...` | Autocomplete. `q` ≥ 2 chars; matches name + normalizedName; max 10, ordered by `usageCount` desc then name. |
| `POST /api/tags` | Get-or-create. `{ "name": "Analisi 2", "category": "STUDY" }` (category optional). If the normalized name already exists, returns the existing tag unchanged. |
| `GET /api/tags/:id` | Single tag + `eventsCount` and `interestedUsersCount`. |

Examples:

```bash
curl "http://localhost:3001/api/tags?category=SPORT&sort=popular"
curl "http://localhost:3001/api/tags/search?q=anal"
curl -X POST http://localhost:3001/api/tags \
  -H "Content-Type: application/json" \
  -d '{"name":"Analisi 2","category":"STUDY"}'
```

### Events

> **Auth:** `POST`, `PATCH /:id`, and `PATCH /:id/cancel` require a Bearer token;
> the creator/owner is taken from the token (no `creatorId` in the body — sending
> one is rejected). `GET` routes are public but optionally authenticated:
> unauthenticated callers see only PUBLIC events; a valid token also reveals the
> caller's own PRIVATE events. A PRIVATE event is **404** to anyone but its creator.

| Method & path | Description |
| --- | --- |
| `GET /api/events` | Paginated events. Query: `page`, `limit`, `search` (title/description/locationName), `university` (creator's), `tag` (name or normalizedName), `category`, `status`, `visibility`, `creatorId`, `from`, `to` (ISO), `sort` = `upcoming` \| `recent` \| `popular`. **Default:** ACTIVE events starting in the future, sorted `upcoming`. Each row includes creator summary, tags, `participantsCount` and `availableSpots` (null when unlimited). No participant list. |
| `GET /api/events/:id` | Full detail + a participants preview (max 10, only JOINED/ATTENDED, public fields, no emails). PRIVATE events return 404 unless the caller is the creator (send a Bearer token). |
| `POST /api/events` | **Protected.** Create an event; the creator is the authenticated user. Resolves `tagIds` + `newTags` (get-or-create, deduplicated), links them, bumps each attached tag's `usageCount` by 1, and enrolls the creator as a JOINED participant — all in one transaction. |
| `PATCH /api/events/:id` | **Protected, creator only.** Rejects CANCELLED/COMPLETED events. Validates dates; rejects lowering `maxParticipants` below the current participant count. If tags are provided, replaces them transactionally and adjusts `usageCount` (+1 added / −1 removed, clamped at 0). |
| `PATCH /api/events/:id/cancel` | **Protected, creator only.** Set status to CANCELLED (cannot cancel a COMPLETED event); empty body. The event is not deleted. |

The default time window applies only when no `from`/`to` and no explicit
`status` are given; passing a `status` (e.g. `COMPLETED`) drops the future-only
filter so past events are returned.

Examples:

```bash
# default upcoming feed
curl "http://localhost:3001/api/events"

# filtered: sport events tagged "calcetto", upcoming
curl "http://localhost:3001/api/events?category=SPORT&tag=calcetto&sort=upcoming"

# create (Bearer token required; no creatorId — it comes from the token)
curl -X POST http://localhost:3001/api/events \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Studio Analisi 2",
    "description": "Sessione pre-esame",
    "locationName": "Biblioteca Centrale",
    "startTime": "2026-09-20T15:00:00.000Z",
    "endTime": "2026-09-20T18:00:00.000Z",
    "maxParticipants": 6,
    "visibility": "PUBLIC",
    "tagIds": ["<existing-tag-uuid>"],
    "newTags": [{ "name": "Ripasso", "category": "STUDY" }]
  }'

# update (creator only)
curl -X PATCH http://localhost:3001/api/events/<event-uuid> \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"maxParticipants":10}'

# cancel (creator only; empty body)
curl -X PATCH http://localhost:3001/api/events/<event-uuid>/cancel \
  -H "Authorization: Bearer <accessToken>"

# list including your own PRIVATE events (send the token on the public GET)
curl "http://localhost:3001/api/events" -H "Authorization: Bearer <accessToken>"
```

**`usageCount` behavior:** a tag's `usageCount` is incremented when it is
attached to an event and decremented (never below 0) when removed during an
update. Adding/removing user *interests* (Phase 3) still does not touch
`usageCount`; full reconciliation of the counter across events and interests is
deferred. `GET /api/tags/:id` exposes both the stored `usageCount` and the live
`eventsCount`/`interestedUsersCount`, so any drift is visible.

### Participation

> **Auth:** `POST /:id/join` and `POST /:id/leave` require a Bearer token and act
> on the authenticated user (no `userId` in the body). `GET /:id/participants` is
> public but optionally authenticated; `GET /api/users/me/participations` is
> protected. Both `POST` routes return HTTP **200**.

| Method & path | Description |
| --- | --- |
| `POST /api/events/:id/join` | **Protected.** Join as the authenticated user. The event must exist, be `ACTIVE`, and start in the future. If a spot is free (or capacity is unlimited) the user becomes `JOINED`; if full, `WAITLISTED`. A previously `CANCELLED` participation is reactivated (status recomputed from capacity, `joinedAt` reset). Already `JOINED`/`WAITLISTED` → **409**; `ATTENDED`/`NO_SHOW` (historical) → **409**. Capacity is enforced inside a Serializable transaction. Returns `{ status, participation, event, participantsCount, availableSpots, waitlistPosition }` (`waitlistPosition` is null unless `WAITLISTED`). |
| `POST /api/events/:id/leave` | **Protected.** Cancel the caller's participation (the row is kept, status → `CANCELLED`). The event must be `ACTIVE` and in the future. If the user was `JOINED`, the earliest `WAITLISTED` user is promoted to `JOINED` **in the same transaction**. Leaving while `WAITLISTED` promotes no one. Already `CANCELLED` → **409**; `ATTENDED`/`NO_SHOW` → **409**; no participation → **404**. Returns `{ status, participation, promotedUser, event, participantsCount, availableSpots }` (`promotedUser` is null when nobody was promoted). |
| `GET /api/events/:id/participants` | Public, optionally authenticated. Paginated participants. Query: `status` = `JOINED` \| `WAITLISTED` \| `ATTENDED` \| `NO_SHOW`, `page`, `limit`. **Default** (no `status`) returns only `JOINED` and `ATTENDED`, ordered by `joinedAt` ascending. Each item is `{ user (public fields, no email), status, joinedAt }`. A PRIVATE event is **404** to anyone but its creator. |
| `GET /api/users/me/participations` | **Protected.** The caller's own participations ("My Events"). Query: `status`, `page`, `limit`, `upcoming` (boolean). `upcoming=true` keeps only events starting now or later, `upcoming=false` only past events, omitted = all. Ordered by event `startTime` ascending. Each item is `{ id, status, joinedAt, event }`, where `event` is a summary with `id`, `title`, `locationName`, `startTime`, `endTime`, `visibility`, `status`, `tags`, and `creator` summary. |

**Capacity rule.** A spot is occupied by `JOINED` **or** `ATTENDED` participants
(same definition as the Events module). `availableSpots = maxParticipants −
occupancy` (never negative), or `null` when the event has no participant cap.

**Waitlist & promotion.** When an event is full, joiners are `WAITLISTED`.
`waitlistPosition` is 1-based among `WAITLISTED` participants ordered by
`joinedAt` ascending. When a `JOINED` user leaves, the single earliest
`WAITLISTED` participant is promoted to `JOINED` within the same transaction, so
occupancy never exceeds capacity and no manual reconciliation is needed.

Examples:

```bash
# log in first and capture the token (see Authentication above)
TOKEN="<accessToken>"

# join an event (200; JOINED or WAITLISTED depending on capacity)
curl -X POST "http://localhost:3001/api/events/<event-uuid>/join" \
  -H "Authorization: Bearer $TOKEN"

# leave an event (200; promotes the next waitlisted user if you were JOINED)
curl -X POST "http://localhost:3001/api/events/<event-uuid>/leave" \
  -H "Authorization: Bearer $TOKEN"

# public participants list (default: JOINED + ATTENDED)
curl "http://localhost:3001/api/events/<event-uuid>/participants"

# only the waitlist
curl "http://localhost:3001/api/events/<event-uuid>/participants?status=WAITLISTED&page=1&limit=20"

# my upcoming participations ("My Events")
curl "http://localhost:3001/api/users/me/participations?upcoming=true" \
  -H "Authorization: Bearer $TOKEN"
```

**Concurrency note.** `join`/`leave` use PostgreSQL **Serializable** isolation to
prevent overbooking the last seat. Under contention a transaction can abort with
a serialization error (Prisma `P2034`); the API surfaces this as **409** with a
retry hint rather than retrying automatically. Automatic retry/backoff is left as
a future improvement.

### Reliability & attendance

> **Auth:** the two attendance `POST` routes and the attendance summary are
> **creator-only** (Bearer token; a non-creator gets **403**). `GET
> /api/users/:id/reliability` is public; `GET /api/users/me/reliability` and the
> history route are protected. Both attendance `POST` routes return HTTP **200**.

**Scoring (MVP).** Confirming attendance writes a `ReliabilityHistory` row and
moves the user's `reliabilityScore`:

| Outcome | Action recorded | Delta |
| --- | --- | --- |
| `ATTENDED` | `ATTENDED_EVENT` | **+1** |
| `NO_SHOW` | `NO_SHOW` | **−5** |

`reliabilityScore` starts at 100 and is **clamped to the range 0–100**: attending
never pushes a user above 100, and no-shows never drop a user below 0. Because of
clamping, the stored score is not always equal to `100 + Σ(scoreDelta)` — the
history records the nominal action value while the score itself is bounded.
`reliabilityScore` is never updated without a matching history entry, and a bulk
confirmation is **all-or-nothing**: if any user is not a participant or not
`JOINED`, the whole request fails and nothing changes.

**Attendance window.** A creator can confirm attendance only **after** the event
has finished: after `endTime` when it is set, otherwise after `startTime`.
Confirming earlier returns **409**. Only `JOINED` participants are eligible;
`WAITLISTED`, `CANCELLED`, already-`ATTENDED` and already-`NO_SHOW` participants
cannot be (re)marked.

| Method & path | Description |
| --- | --- |
| `POST /api/events/:id/attendance` | **Creator only.** Bulk confirmation. Body `{ attendedUserIds: string[], noShowUserIds: string[] }` (each optional, but at least one must be non-empty; a user may not appear twice). Marks the listed `JOINED` participants `ATTENDED`/`NO_SHOW`, writes history, updates scores — one transaction. Returns `{ event:{id,title}, markedAttended, markedNoShow, participants, updatedReliability }`. |
| `POST /api/events/:eventId/participants/:userId/attendance` | **Creator only.** Single-participant version. Body `{ "status": "ATTENDED" }` or `{ "status": "NO_SHOW" }`. Same rules as bulk. Returns `{ event:{id,title}, participant, reliability }`. |
| `GET /api/events/:id/attendance/summary` | **Creator only.** Event summary plus participants grouped by status: `JOINED`, `ATTENDED`, `NO_SHOW`, `CANCELLED`, `WAITLISTED` (each entry is the public user summary + `joinedAt`). Helps the creator manage attendance. |
| `GET /api/users/:id/reliability` | Public. `{ user (public, no email), reliabilityScore, totalEventsEvaluated, attendedCount, noShowCount, lastHistoryEntries (≤10) }`. `totalEventsEvaluated = attendedCount + noShowCount`. |
| `GET /api/users/me/reliability` | **Protected.** Same shape as above for the authenticated user. |
| `GET /api/users/me/reliability/history` | **Protected.** Paginated history. Query: `page`, `limit`, `action` (`ReliabilityAction` filter). Each item: `{ id, action, scoreDelta, reason, createdAt, event }` (`event` is a light summary, or null if the event was deleted). |

Errors: event not found / user not found → **404**; caller is not the creator →
**403**; event `CANCELLED` → **409**; attendance window not open → **409**; a
listed user is not a participant → **400**; a participant is not `JOINED`
(ineligible) → **409**; a user listed in both arrays (or twice) → **400**.

Examples:

```bash
TOKEN="<creator-accessToken>"

# bulk: two attended, one no-show (after the event has ended)
curl -X POST "http://localhost:3001/api/events/<event-uuid>/attendance" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"attendedUserIds":["<uuid-1>","<uuid-2>"],"noShowUserIds":["<uuid-3>"]}'

# single participant
curl -X POST "http://localhost:3001/api/events/<event-uuid>/participants/<user-uuid>/attendance" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"NO_SHOW"}'

# creator's attendance summary (grouped by status)
curl "http://localhost:3001/api/events/<event-uuid>/attendance/summary" \
  -H "Authorization: Bearer $TOKEN"

# public reliability of a user
curl "http://localhost:3001/api/users/<user-uuid>/reliability"

# my reliability + history (filter by action)
curl "http://localhost:3001/api/users/me/reliability" -H "Authorization: Bearer $TOKEN"
curl "http://localhost:3001/api/users/me/reliability/history?action=NO_SHOW&page=1&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

### Tag normalization

`normalizeTagName` (`src/common/utils/normalize-tag.ts`) produces the canonical,
deduplicated form stored in `Tag.normalizedName`: trim → lowercase → strip
accents → keep only `[a-z0-9]`. So `"Analisi 2"`, `"ANALISI_2"` and
`"Analisi-2!"` all collapse to `analisi2`, and creating any of them returns the
same single tag. A name that normalizes to an empty string (only punctuation) is
rejected with 400. Covered by Jest (`src/common/utils/normalize-tag.spec.ts`, run
via `npm test`); `npm run test:normalize` keeps a dependency-free check as well.

## Design system

Light, warm, **sand/taupe with olive primary and terracotta accents**, mobile-first,
with the palette defined as tokens in `frontend/src/styles/globals.css` (components
reference only the semantic tokens, so the whole theme is controlled from that one
file):

| Token | Hex | Usage |
| --- | --- | --- |
| Background | `#E7D8C2` | App background (warm sand/taupe — never white) |
| Surface / Card | `#F8F3EA` | Cards, inputs (warm ivory) |
| Elevated | `#EFE2D0` | Raised surfaces, skeletons |
| Primary | `#6F7D45` | Muted olive — primary CTAs (dominant color) |
| Accent | `#B86B3C` | Muted terracotta — accents, used sparingly |
| Destructive | `#B42318` | Errors, destructive actions |
| Text | `#1F2933` | Foreground text |
| Secondary text | `#5F6757` | Muted text |
| Border | `#C9B89E` | Subtle warm taupe borders (not orange) |

Typography is **Inter** (loaded via `next/font`). Reusable primitives include
`Button`, `Card`, `Input`, `Modal`, `TagPill`, `BottomNavigation`, and
`PageContainer`. The theme has only ever changed by remapping these tokens (dark →
orange/white → sage/cream → the current warm sand/taupe) — no component layouts were
changed. Sand/cream + olive is the identity; terracotta is an accent only.

## Conventions

- **Strict TypeScript** in both apps.
- **Absolute imports** in the frontend via the `@/*` alias (`@/components/...`).
  The backend uses relative imports (standard NestJS) to avoid runtime path
  resolution.
- Prettier is the formatter; ESLint handles correctness (formatting rules are
  disabled in ESLint to avoid conflicts).
