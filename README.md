# Social University Platform

A social platform for university students to discover and create events, join
communities and study groups, organize sports activities, and build a
reliability score through tags and shared interests.

> **Status — Phase 2: Database modeling.** The full MVP data model is in place:
> 7 Prisma models, 5 enums, the initial migration, and a realistic seed dataset.
> Business APIs, authentication, and the reliability scoring algorithm are not
> implemented yet. The frontend still runs on placeholder screens and mock data.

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
NEXT_PUBLIC_APP_NAME=Quad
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
```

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

## Design system

Dark-first, mobile-first, with the official palette defined as tokens in
`frontend/src/styles/globals.css`:

| Token | Hex | Usage |
| --- | --- | --- |
| Background | `#0F1115` | App background |
| Surface | `#1A1D24` | Cards, inputs |
| Elevated | `#232733` | Borders, raised surfaces |
| Primary | `#7C5CFF` | Primary actions, accents |
| Accent | `#A78BFA` | Highlights, active states |
| Text | `#F5F7FA` | Foreground text |
| Secondary text | `#9CA3AF` | Muted text |

Typography is **Inter** (loaded via `next/font`). Reusable primitives include
`Button`, `Card`, `Input`, `Modal`, `TagPill`, `BottomNavigation`, and
`PageContainer`.

## Conventions

- **Strict TypeScript** in both apps.
- **Absolute imports** in the frontend via the `@/*` alias (`@/components/...`).
  The backend uses relative imports (standard NestJS) to avoid runtime path
  resolution.
- Prettier is the formatter; ESLint handles correctness (formatting rules are
  disabled in ESLint to avoid conflicts).
