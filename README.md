# Flowgrid

**Plan smarter. Work together. Deliver better.**

Flowgrid is a modern, multi-tenant **project & task management SaaS**. It helps
teams organize workspaces, manage projects, assign tasks, collaborate and monitor
progress from one centralized platform — with the usability of Linear, the
board-first feel of Trello and the structure of Asana.

> Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4,
> Prisma + PostgreSQL and Auth.js.

---

## Table of contents

- [Highlights](#highlights)
- [Feature overview](#feature-overview)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Demo credentials](#demo-credentials)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Brand & design system](#brand--design-system)
- [Security model](#security-model)

---

## Highlights

- **Multi-tenant by design** — every project, task, comment and activity record
  is scoped to a workspace; cross-tenant access is impossible through the UI or API.
- **Role-based access control** — `OWNER`, `ADMIN` and `MEMBER` roles with
  server-enforced permissions on every mutation.
- **Kanban board** with drag-and-drop status updates (optimistic UI).
- **Task workspace** with search, filters, sorting, cursor pagination,
  priorities, assignees, due dates, labels and threaded comments.
- **Dashboard analytics** — status/priority breakdowns, weekly completion trend
  and per-project progress charts.
- **Invitations & team management** — invite by email, shareable invite links,
  change roles, remove members.
- **Polished, responsive UI** — mobile-first, dark mode, accessible components.
- **Typed end-to-end** — Zod validation on every input, Prisma types everywhere,
  zero `any` in the data layer.

---

## Feature overview

| Area | Capabilities |
| --- | --- |
| **Workspaces** | Create workspace, switch workspace, rename, delete (owner only) |
| **Members** | Invite by email, invite links, role changes, remove members |
| **Projects** | Create/rename/delete, status (Active / Completed / Archived), search & filter |
| **Tasks** | Title, description, status, priority, assignee, due date, labels, project |
| **Board** | Drag-and-drop Kanban across To Do / In Progress / In Review / Done |
| **Comments** | Threaded comments on tasks with edit & delete |
| **Activity** | Automatic workspace activity feed on every meaningful change |
| **Dashboard** | Stat cards, charts, upcoming deadlines, recent projects, my tasks |
| **Auth** | Email + password (bcrypt), JWT sessions, protected routes via middleware |
| **API** | Cursor-paginated, workspace-scoped `GET /api/v1/tasks` |

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Components, Server Actions) |
| Language | TypeScript 5 (strict) |
| UI | React 19, Tailwind CSS v4, Lucide React, Recharts |
| Forms | React Hook Form + Zod resolvers |
| Drag & drop | `@dnd-kit` |
| Database | PostgreSQL + Prisma ORM 6 |
| Auth | Auth.js (NextAuth v5) — Credentials provider, JWT strategy |
| Utilities | `date-fns`, `clsx`, `tailwind-merge` |
| Tests | Vitest (unit) + Playwright (e2e) |

---

## Architecture

Flowgrid uses a layered, server-first architecture:

```
Route (app/)  →  Guard (lib/auth/guards)  →  Data (data/*.data)  →  Prisma
      │                                            ▲
      └── Client Components  ── Server Actions ────┘  (actions/*.actions)
```

- **`src/app`** — routing, layouts and server components. Each page resolves the
  workspace from the URL slug and delegates rendering to a client component.
- **`src/lib/auth/guards.ts`** — `requireUser`, `requireWorkspaceBySlug`,
  `requireWorkspaceRole`. Every request is authenticated and tenant-scoped here.
- **`src/data/*`** — server-only query modules (`import "server-only"`). No
  Prisma client ever reaches the browser.
- **`src/actions/*`** — Server Actions that validate input with Zod, re-check
  authorization, mutate the database and return a uniform
  `ActionResponse<T>` (`{ ok: true, data } | { ok: false, error }`).
- **`src/components`** — presentational + interactive UI. Client components only
  receive serializable props.

**Multi-tenancy isolation.** The workspace is always resolved on the server from
the authenticated session + URL slug. Repository functions take a `workspaceId`
and filter by it, so a member of workspace A can never read or mutate workspace B.

---

## Getting started

### Prerequisites

- **Node.js 20+**
- **PostgreSQL 14+** running locally (or a hosted Postgres such as Neon)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Minimum required:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
AUTH_SECRET="<generate with: openssl rand -base64 32>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Create the database schema

```bash
npm run db:push      # quick sync (dev)
# or
npm run db:migrate   # versioned migrations
```

### 4. Seed demo data (optional but recommended)

```bash
npm run db:seed
```

### 5. Run the dev server

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## Demo credentials

The seed script creates two workspaces (**Acme Corp**, **Beta Team**), several
projects, tasks, comments and activity. All demo users share the same password.

| Email | Role | Workspace |
| --- | --- | --- |
| `owner@demo.com` | Owner | Acme Corp, Beta Team |
| `admin@demo.com` | Admin | Acme Corp |
| `member@demo.com` | Member | Acme Corp |

**Password:** `Demo@12345` (override with `SEED_DEMO_PASSWORD`).

> Demo data is for local development only — never seed it into production.

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string. |
| `AUTH_SECRET` | ✅ | Secret used to sign sessions. `openssl rand -base64 32`. |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public base URL, used to build invitation links. |
| `AUTH_TRUST_HOST` | — | Set to `true` behind a proxy (Vercel does this automatically). |
| `SEED_DEMO_PASSWORD` | — | Password applied to seeded users (default `Demo@12345`). |

---

## Available scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Generate Prisma Client and build for production. |
| `npm start` | Start the production server. |
| `npm run lint` | Lint with ESLint. |
| `npm run typecheck` | Type-check with `tsc --noEmit`. |
| `npm run db:push` | Push the Prisma schema to the database. |
| `npm run db:migrate` | Create and apply a development migration. |
| `npm run db:seed` | Seed demo data. |
| `npm run db:studio` | Open Prisma Studio. |
| `npm test` | Run unit tests (Vitest). |
| `npm run test:e2e` | Run end-to-end tests (Playwright). |

---

## Project structure

```
MYTRIPNEW/
├── prisma/
│   ├── schema.prisma        # Data model (User, Workspace, Membership, …)
│   ├── migrations/          # Versioned SQL migrations
│   └── seed.mts             # Demo data seeder
├── src/
│   ├── actions/             # Server Actions (auth, workspace, project, task, comment, invitation)
│   ├── app/                 # App Router routes, layouts, error/not-found states
│   │   ├── (auth)/          # login, register
│   │   ├── (dashboard)/w/[slug]/…   # workspace dashboard, projects, tasks, board, members, settings, activity
│   │   ├── api/             # auth handler + REST v1
│   │   ├── invite/[token]/  # invitation acceptance
│   │   ├── onboarding/      # first workspace creation
│   │   └── page.tsx         # marketing landing
│   ├── components/          # UI + layout + feature components
│   ├── data/                # Server-only query modules
│   ├── lib/                 # auth, db, validations, utils
│   ├── types/               # Shared TypeScript types
│   └── middleware.ts        # Route protection
└── README.md · DEPLOYMENT.md
```

---

## Testing

```bash
npm run typecheck    # static type safety
npm test             # unit tests
npm run test:e2e     # Playwright end-to-end
```

---

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for a full production guide covering
Neon (or any managed Postgres), Vercel, environment configuration, migrations
and post-deploy verification.

---
🚀 Live Demo: https://flowgrid-tau.vercel.app/w/beta-team

## Brand & design system

| Token | Value |
| --- | --- |
| Primary | Indigo `#6366F1` |
| Secondary | Violet `#8B5CF6` |
| Dark | `#111827` |
| Light background | `#F8FAFC` |
| Typography | Inter |
| Icons | Lucide React |

The brand mark is a reusable SVG component (`src/components/shared/logo.tsx`)
built on a geometric grid/network concept — a gradient rounded square with a
connected node lattice. It ships as `<FlowgridMark />` (icon only) and
`<Logo />` (icon + wordmark) and is used consistently across the landing page,
authentication screens, sidebar, topbar, metadata and error/empty states.

---

## Security model

- Passwords hashed with **bcrypt** (cost 12); never stored or logged in plain text.
- **JWT** sessions (30-day max age) signed with `AUTH_SECRET`.
- Middleware blocks unauthenticated access to all non-public routes.
- Every Server Action **re-validates** the session and workspace role — the client
  is never trusted for authorization.
- All input is validated with **Zod** at the server boundary.
- Tenant isolation is enforced in the data layer via `workspaceId` scoping.

---

## License

Private — © Flowgrid. All rights reserved.
