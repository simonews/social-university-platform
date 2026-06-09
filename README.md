# Social University Platform

A social platform for university students to discover and create events, join
communities and study groups, organize sports activities, and build a
reliability score through tags and shared interests.

> **Status — Phase 1: Foundation.** This phase establishes the technical
> foundation only. No business logic, authentication, API endpoints, or
> database models are implemented yet. The frontend ships placeholder screens
> backed by mock data so the architecture and design system are tangible.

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
    │   └── schema.prisma         # Datasource + generator (no models yet)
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

> No migrations are needed yet — the schema defines no models in this phase.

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
| `npm run prisma:studio` | Open Prisma Studio |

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
