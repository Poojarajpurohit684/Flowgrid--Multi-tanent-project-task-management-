# Flowgrid — Project Guide

Flowgrid is a multi-tenant project and task management web application. Teams
can create workspaces, organize projects, track work on a Kanban board, invite
members, collaborate on tasks, and monitor progress from a dashboard.

This guide describes the application, its architecture and database, the source
tree, and how to run it locally.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Database](#database)
- [Folder map](#folder-map)
- [Routes and API](#routes-and-api)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Demo account and seed data](#demo-account-and-seed-data)
- [Available commands](#available-commands)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Deployment](#deployment)

## Features

- Workspaces with membership roles: owner, admin, and member.
- Projects with active, completed, and archived states.
- Tasks with status, priority, assignee, due date, and comments.
- Drag-and-drop Kanban board with To Do, In Progress, In Review, and Done
  columns.
- Task search, filters, sorting, and cursor-based pagination.
- Dashboard statistics, charts, deadlines, assigned tasks, and recent activity.
- Invitations, workspace membership management, notifications, and activity
  history.
- Credential-based registration and login.
- Responsive interface, theme toggle, and reusable UI components.
- Workspace-scoped data access enforced on the server.

On small screens, the workspace navigation provides a **More** menu for
Activity and Settings, task lists use compact cards, and Kanban columns can be
swiped horizontally.

## Technology stack

| Area | Technology |
| --- | --- |
| Web framework | Next.js 15 App Router |
| Language | TypeScript with strict checking |
| UI | React 19, Tailwind CSS v4, Lucide React |
| Charts | Recharts |
| Forms and validation | React Hook Form, Zod |
| Drag and drop | `@dnd-kit` |
| Authentication | Auth.js / NextAuth v5 credentials provider |
| Database access | Prisma ORM 6 |
| Database | PostgreSQL |
| Password hashing | bcryptjs |
| Unit tests | Vitest |
| Browser tests | Playwright |

## Architecture

The application uses a server-first, layered structure:

```text
Browser
  │
  ├── Next.js App Router pages and React components
  ├── Server Actions ── validate input ── authorize ── mutate data
  ├── API route handlers ── authenticate and authorize
  └── Data modules ── workspace-scoped Prisma queries
                                  │
                             PostgreSQL
```

### Request and authorization flow

1. Auth.js validates credentials against the user record and its bcrypt
   password hash, then issues a JWT-backed session.
2. Middleware redirects unauthenticated visitors to `/login` for protected
   pages. The landing, login, register, and invitation routes are public.
3. Server pages, Server Actions, and API routes use helpers in
   `src/lib/auth/guards.ts` to require a signed-in user and resolve workspace
   membership.
4. Data modules receive the authorized workspace ID and scope their Prisma
   queries to that workspace.
5. Mutations validate input with Zod, check authorization again on the server,
   write data, and revalidate the relevant page where applicable.

Client components handle interactive UI, but are not the source of truth for
authentication, tenant access, or permissions.

### Main layers

- **`src/app/`** — App Router pages, layouts, metadata, API routes, and error
  states.
- **`src/components/`** — UI and interactive feature components.
- **`src/actions/`** — Server Actions for authentication, workspaces, projects,
  tasks, comments, invitations, and notifications.
- **`src/data/`** — server-side Prisma query modules.
- **`src/lib/`** — auth, authorization guards, Prisma client, validation
  schemas, and shared utilities.
- **`prisma/`** — Prisma schema, SQL migrations, and demo data seeder.

## Database

PostgreSQL is the only configured database provider. The Prisma data model is
defined in [`prisma/schema.prisma`](./prisma/schema.prisma), and the initial
versioned migration is in `prisma/migrations/`.

| Model | Purpose |
| --- | --- |
| `User` | Account, password hash, and relationships to owned workspaces, tasks, comments, and activities. |
| `Workspace` | Tenant boundary for projects, members, activities, invitations, and notifications. |
| `Membership` | User-to-workspace relationship and workspace role. One membership per user/workspace pair. |
| `Project` | Workspace-owned project containing tasks. |
| `Task` | Work item in a project, with status, priority, optional assignee and due date. |
| `Comment` | User-authored comment on a task. |
| `Invitation` | Workspace invitation with role, status, token hash, and expiration. |
| `Activity` | Workspace-scoped record of actions and affected entities. |
| `Notification` | User notification, optionally associated with a workspace. |

Important enums:

- **Role:** `OWNER`, `ADMIN`, `MEMBER`
- **Task status:** `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`
- **Priority:** `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- **Project status:** `ACTIVE`, `COMPLETED`, `ARCHIVED`
- **Invitation status:** `PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`

IDs use Prisma-generated CUIDs. Several relations have cascade deletion rules;
see the schema before changing deletion behavior. Indexes support common lookups
such as workspace membership, workspace project lists, task status, and task
assignees.

For local development, `npm run db:push` synchronizes the schema without
creating a migration. To create and apply a development migration, use
`npm run db:migrate`. For deployment, use `npx prisma migrate deploy` when
migration history exists.

## Folder map

```text
MYTRIPNEW/
├── prisma/
│   ├── migrations/                  # Versioned database migrations
│   ├── schema.prisma                # PostgreSQL data model
│   └── seed.mts                     # Local demo users and sample records
├── src/
│   ├── actions/                     # Server Actions and mutations
│   ├── app/
│   │   ├── (auth)/                  # Login and registration
│   │   ├── (dashboard)/w/[slug]/    # Workspace dashboard and feature pages
│   │   ├── api/                     # Health, Auth.js, and REST API handlers
│   │   ├── invite/[token]/          # Invitation acceptance
│   │   ├── onboarding/              # Initial workspace setup
│   │   ├── layout.tsx               # Root layout and metadata
│   │   └── page.tsx                 # Public landing page
│   ├── components/
│   │   ├── auth/                    # Login and registration forms
│   │   ├── board/                   # Kanban board
│   │   ├── dashboard/               # Stats, charts, activity, and tasks
│   │   ├── layout/                  # Sidebar, topbar, and notifications
│   │   ├── members/                 # Workspace member UI
│   │   ├── projects/                # Project UI
│   │   ├── shared/                  # Shared application components
│   │   ├── tasks/                   # Task UI
│   │   ├── ui/                      # Reusable primitive components
│   │   └── workspace/               # Workspace onboarding UI
│   ├── data/                        # Server-side database queries
│   ├── lib/
│   │   ├── auth/                    # Auth.js setup and authorization guards
│   │   ├── db/                      # Prisma client
│   │   └── validations/             # Zod schemas
│   ├── types/                       # Shared TypeScript types
│   └── middleware.ts                # Page access and auth redirects
├── tests/unit/                      # Vitest unit tests
├── .env.example                     # Environment variable template
├── DEPLOYMENT.md                    # Production deployment guide
├── next.config.ts                   # Next.js configuration
├── package.json                     # Scripts and dependencies
├── tsconfig.json                    # TypeScript configuration and @ alias
└── vitest.config.ts                 # Unit-test configuration
```

The `@/` import alias points to `src/`.

## Routes and API

### Pages

| Route | Purpose |
| --- | --- |
| `/` | Public landing page |
| `/login` | Sign in |
| `/register` | Create an account |
| `/onboarding` | Create an initial workspace |
| `/invite/[token]` | Accept an invitation |
| `/w/[slug]` | Workspace dashboard |
| `/w/[slug]/projects` | Workspace projects |
| `/w/[slug]/projects/[id]` | Project details |
| `/w/[slug]/tasks` | Workspace tasks |
| `/w/[slug]/tasks/[id]` | Task details |
| `/w/[slug]/board` | Kanban board |
| `/w/[slug]/members` | Workspace members and invitations |
| `/w/[slug]/activity` | Workspace activity |
| `/w/[slug]/settings` | Workspace settings |

### API

- `GET /api/v1/tasks` returns a workspace-scoped, cursor-paginated task feed.
  Supply the required `slug` query parameter. Supported filters include
  `cursor`, `limit` (1–100, default 12), `status`, `priority`, `assignee`,
  `projectId`, `overdue`, `sort`, and `q`. The board requests up to 50 tasks
  at a time; project task lists are also paginated.
- `/api/auth/[...nextauth]` is the Auth.js handler.

The task API requires an authenticated workspace member. Invalid or missing
filters and workspace access failures are returned as HTTP errors.

## Run locally

### Prerequisites

- Node.js 20 or newer and npm.
- PostgreSQL 14 or newer, running locally or available through a hosted provider.

### 1. Install dependencies

From the project directory:
 
```powershell
npm install
```

### 2. Configure environment variables

In PowerShell, copy the example file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set a working PostgreSQL connection string, an auth secret,
and the local application URL. Example:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
AUTH_SECRET="replace-with-a-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SEED_DEMO_PASSWORD="Demo@12345"
```

For local development, both database values can use the same direct PostgreSQL
URL. In production, `DATABASE_URL` must be the pooled Neon URL and `DIRECT_URL`
the unpooled URL used by Prisma migrations. Create the `flowgrid` database in
PostgreSQL first if it does not exist. Keep real `.env` values private; do not
commit secrets.

### 3. Create or update the schema

For a local development database:

```powershell
npm run db:push
```

Alternatively, create and apply a development migration:

```powershell
npm run db:migrate
```

### 4. Add optional demo data

```powershell
npm run db:seed
```

The seed command creates demo users, workspaces, projects, tasks, comments, and
activity. Local databases can be seeded without extra flags. Remote or
production databases require `ALLOW_PRODUCTION_SEED=true` and a unique
`SEED_DEMO_PASSWORD` of at least 16 characters; the script never prints the
password.

### 5. Start the development server

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If port 3000 is already
occupied, Next.js will select another available port and print its URL in the
terminal.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma. |
| `DIRECT_URL` | Yes | Direct/unpooled PostgreSQL URL used by Prisma migrations. |
| `AUTH_SECRET` | Yes | Secret used by Auth.js to sign session tokens. Use a strong random value. |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL used when generating invitation links. |
| `AUTH_TRUST_HOST` | Sometimes | Set to `true` when required by the hosting proxy. |
| `AUTH_URL` | No | Optional on Vercel; set only when the deployment needs an explicit Auth.js base URL. |
| `SEED_DEMO_PASSWORD` | No | Password assigned to seeded demo accounts; defaults to `Demo@12345`. |
| `ALLOW_PRODUCTION_SEED` | No | Must be `true` for one-time seeding of a remote/production database. |

See [`.env.example`](./.env.example) for the template. Do not copy real
credentials into documentation or source control.

## Demo account and seed data

After running `npm run db:seed`, the seeded accounts use the password configured
by `SEED_DEMO_PASSWORD` (default: `Demo@12345`):

| Email | Role |
| --- | --- |
| `owner@demo.com` | Owner |
| `admin@demo.com` | Admin |
| `member@demo.com` | Member |

The seed operation is idempotent for its demo users and initial sample records.
For a remote database, run it only when intentionally adding demo accounts,
with `ALLOW_PRODUCTION_SEED=true` and a unique `SEED_DEMO_PASSWORD` set for that
run. Keep that password private and do not leave the production-seed flag set
afterward.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Generate Prisma Client and create a production build. |
| `npm start` | Start the built production application. |
| `npm run typecheck` | Run TypeScript without emitting output. |
| `npm run lint` | Run the configured Next.js lint command. |
| `npm test` | Run the Vitest unit-test suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run test:e2e` | Run the Playwright end-to-end suite. |
| `npm run db:push` | Synchronize Prisma schema with the database (development). |
| `npm run db:migrate` | Create and apply a development migration. |
| `npm run db:seed` | Insert or update local demo data. |
| `npm run db:studio` | Open Prisma Studio for database inspection. |

## Testing

Run the type check and unit tests:

```powershell
npm run typecheck
npm test
```

End-to-end tests are run with:

```powershell
npm run test:e2e
```

Unit tests are under `tests/unit/`; their Vitest settings and `@/` alias are
configured in `vitest.config.ts`.

## Troubleshooting

| Problem | Check |
| --- | --- |
| `Environment variable not found: DATABASE_URL` | Confirm `.env` exists in the project root and contains `DATABASE_URL`. |
| Prisma cannot connect (`P1001`) | Check PostgreSQL is running, the database exists, and the connection string and network access are correct. |
| Login says “Invalid email or password” | Run `npm run db:seed`, use `owner@demo.com`, and enter the value of `SEED_DEMO_PASSWORD` (default `Demo@12345`). |
| Sign-in redirects repeat or Auth.js reports a configuration error | Confirm `AUTH_SECRET` is present and `NEXT_PUBLIC_APP_URL` matches the local URL. |
| Port 3000 is occupied | Use the alternate port printed by `npm run dev`. |
| Prisma Client is stale after a schema change | Run `npx prisma generate` or `npm run build`. |
| Invitation link uses the wrong host | Set `NEXT_PUBLIC_APP_URL` to the URL users should open. |

## Deployment

1. Push the repository to GitHub. `.env` and other environment files are
   ignored; `.env.example` is the only environment template intended for source
   control.
2. Use the existing Neon project or create one. Configure Vercel with the
   pooled Neon URL as `DATABASE_URL`, the direct URL as `DIRECT_URL`, and a
   strong `AUTH_SECRET`. `AUTH_URL` is optional on Vercel.
3. From your own machine, run `npx prisma migrate deploy` with `DIRECT_URL`
   pointing to Neon. The build runs `prisma generate && next build`; it does not
   apply migrations.
4. If demo records are intentionally needed, seed once from your machine with
   `ALLOW_PRODUCTION_SEED=true` and a unique `SEED_DEMO_PASSWORD` of at least
   16 characters. Do not commit either value or leave the flag enabled.
5. After deployment, check `/api/health`, register a user, create a workspace,
   project, and task, then verify a separate workspace cannot access that data.

---

Private project — Flowgrid.
