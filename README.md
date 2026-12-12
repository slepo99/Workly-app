# Workly

**A team workspace for projects, tasks, meetings, and day-to-day collaboration.**

Workly brings project planning and team activity into one place. Teams can organize work into projects, assign and track tasks, coordinate meetings, and manage access according to user roles.

<!-- Screenshot needed: Add a wide dashboard screenshot. Suggested file: docs/screenshots/dashboard.png -->

## Contents

- [Highlights](#highlights)
- [Features](#features)
- [Roles and access](#roles-and-access)
- [Technology](#technology)
- [Application architecture](#application-architecture)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Database migrations](#database-migrations)
- [API documentation](#api-documentation)
- [Test accounts](#test-accounts)
- [Project structure](#project-structure)
- [Development checks](#development-checks)

## Highlights

- Project-focused workspace with project members, project roles, and project progress.
- Task planning with statuses, date ranges, assignees, comments, and activity history.
- Meeting scheduling with project links and explicit attendee lists.
- Role-based access enforced by the server.
- Dashboard with task statistics, recent activity, deadlines, and upcoming meetings.
- English and Ukrainian interface translations.
- Responsive layouts for desktop and smaller screens.

## Features

### Dashboard

The dashboard gives each user a quick view of relevant work, including project and task statistics, recent task activity, upcoming deadlines, and the next meeting. The data shown follows the user's role and access rules.

<!-- Screenshot needed: Dashboard showing statistics, recent activity, deadlines, and the upcoming meeting. -->

### Projects

- Browse projects available to the signed-in user.
- Search and filter projects, with pagination and URL-synced list state.
- Create projects with a name, description, status, and optional image.
- Open a project workspace to view its information, members, project roles, and tasks.
- Manage project members and their project-level roles when permitted.
- Track project task counts and progress.

<!-- Screenshot needed: Projects list with search, status filters, and project cards or table. -->
<!-- Screenshot needed: Project details page showing project information, members, and tasks. -->

### Tasks

- Create and update tasks within projects.
- Set task status, description, start date, end date, and one or more assignees.
- Browse tasks grouped by project; search, filter by status, sort, and paginate.
- View task details, project context, assignees, and activity history.
- Add comments and review task changes.
- Update task status according to role and assignment permissions.

<!-- Screenshot needed: Task list with project groups, filters, search, and sorting. -->
<!-- Screenshot needed: Task details showing status, dates, assignees, comments, and activity log. -->

### Meetings

- Schedule meetings and link them to projects.
- Add attendees and provide a meeting link, description, and date range.
- Browse meetings in which the current user participates.
- Update or cancel meetings according to meeting permissions.

<!-- Screenshot needed: Meetings page with a meeting card expanded to show details and attendees. -->

### Users and profiles

- Browse and search user accounts when permitted.
- View profile information, project memberships, task statistics, and role-filtered task lists.
- Update profile details and avatar.
- Manage user accounts and roles according to administrator permissions.

<!-- Screenshot needed: User directory and a user profile page with statistics and visible tasks. -->

### Account and preferences

- Register and sign in with an email address and password.
- Sign out of the current browser session and synchronize sign-out across open tabs.
- Switch the interface between English and Ukrainian.
- Choose light, dark, or system color mode.

<!-- Screenshot needed: Sign-in page and account settings menu showing language, theme, and sign-out options. -->

## Roles and access

Workly supports four roles: **Superadmin**, **Admin**, **Manager**, and **Worker**. Access is checked by the server and also depends on project membership, task assignment, or meeting participation.

| Role       | Summary                                                                                                                                                                     |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Superadmin | Broad administrative access to projects, tasks, users, and role management. Meeting access still requires participation.                                                    |
| Admin      | Broad access to projects, tasks, and user management. Role changes are restricted for admin and superadmin accounts. Meeting access still requires participation.           |
| Manager    | Can create projects and fully manage projects they belong to, including project tasks, members, project roles, and task assignees. Cannot remove themselves from a project. |
| Worker     | Can view projects they belong to and tasks assigned to them. Cannot create projects or tasks; can update the status of assigned tasks.                                      |

Meeting visibility is participant-based for every role. A user's profile does not grant access to otherwise inaccessible projects, tasks, or meetings.

See [RBAC.md](RBAC.md) for the complete permission matrix and detailed rules.

> **Workspace scope:** The current data model is single-workspace. Separate company or organization data isolation is not implemented yet.

## Technology

| Area                 | Technologies                                                     |
| -------------------- | ---------------------------------------------------------------- |
| Web application      | Nuxt 4, Vue 3, TypeScript                                        |
| UI and styling       | Nuxt UI, Tailwind CSS 4                                          |
| Client state         | Pinia                                                            |
| Internationalization | `@nuxtjs/i18n`, English and Ukrainian locale files               |
| Server API           | Nitro, H3, Zod validation                                        |
| Authentication       | JWT using `jose`, HTTP-only cookies, `bcryptjs` password hashing |
| Database             | PostgreSQL, Drizzle ORM, Drizzle Kit migrations                  |
| Image storage        | Supabase Storage                                                 |
| API reference        | OpenAPI 3 and Swagger UI                                         |

## Application architecture

```mermaid
flowchart LR
    Browser[Browser: Nuxt and Vue app] --> API[Nitro server API]
    API --> Auth[Authentication and authorization]
    API --> Services[Server services and access policies]
    Services --> ORM[Drizzle ORM]
    ORM --> DB[(PostgreSQL)]
    Services --> Storage[Supabase Storage]
```

The frontend communicates with server endpoints under `/api`. Server routes validate request data and delegate application work to services. Services use Drizzle to query PostgreSQL and apply role, project-membership, task-assignment, and meeting-participation rules.

## Getting started

### Prerequisites

- Node.js 22.19 or later and npm (matching the current Nuxt engine requirement).
- Docker Desktop or another Docker Compose-compatible runtime for local PostgreSQL.
- A Supabase project with Storage enabled for image upload features.

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL

The included Compose file starts a local PostgreSQL 17 database:

```bash
docker compose up -d postgres
```

Default local connection string:

```text
postgresql://workly:workly@localhost:5432/workly
```

### 3. Configure environment variables

Create a `.env` file in the project root. See [Environment configuration](#environment-configuration) for the required values.

### 4. Apply database migrations

```bash
npx drizzle-kit migrate
```

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment configuration

The server reads these variables from the root `.env` file:

| Variable                  | Required | Description                                                                                               |
| ------------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`            | Yes      | PostgreSQL connection string.                                                                             |
| `JWT_SECRET`              | Yes      | Secret used to sign and verify authentication tokens. Use a long, random value outside local development. |
| `SUPABASE_URL`            | Yes      | Supabase project URL.                                                                                     |
| `SUPABASE_SECRET_KEY`     | Yes      | Server-side Supabase secret key. Never expose it in browser code or commit it.                            |
| `SUPABASE_STORAGE_BUCKET` | Yes      | Storage bucket used for uploaded images.                                                                  |

Example local configuration:

```dotenv
DATABASE_URL=postgresql://workly:workly@localhost:5432/workly
JWT_SECRET=replace-with-a-long-random-development-secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-server-side-secret-key
SUPABASE_STORAGE_BUCKET=your-image-bucket
```

Keep real credentials in `.env` or your deployment secret manager. Do not commit them.

## Database migrations

The Drizzle schema is defined in [`server/db/schema.ts`](server/db/schema.ts), and versioned SQL migrations are stored in [`server/db/migrations`](server/db/migrations).

Generate a migration after changing the schema:

```bash
npx drizzle-kit generate
```

Apply pending migrations:

```bash
npx drizzle-kit migrate
```

Review generated SQL before applying it to a shared or production database. Back up important data before production migrations.

## API documentation

When the application is running, open [http://localhost:3000/docs](http://localhost:3000/docs) for the Swagger UI. The OpenAPI document is available at `/api-docs/openapi.json`.

## Test accounts

The repository includes a local-only seed command that creates these test accounts in the database configured by `DATABASE_URL`. Run it after applying the migrations:

```bash
npm run db:seed:test-users
```

The command reads the root `.env`, hashes the passwords, creates only accounts that do not already exist, and refuses to run when `NODE_ENV=production`. Existing accounts are left unchanged. These credentials are for local development and testing only; never use them for production accounts.

| Role       | Email                     | Password        |
| ---------- | ------------------------- | --------------- |
| Admin      | `admin123@gmail.com`      | `admin123`      |
| Superadmin | `superadmin123@gmail.com` | `superadmin123` |
| Manager    | `manager123@gmail.com`    | `manager123`    |
| Worker     | `worker123@gmail.com`     | `worker123`     |

## Project structure

```text
app/
  components/       Reusable UI components grouped by feature
  composables/      Page logic, API clients, and shared client utilities
  layouts/          Authenticated, public, and authentication layouts
  middleware/       Client-side route access checks
  pages/            Dashboard, projects, tasks, meetings, and user routes
  stores/             Pinia stores
  assets/             Styles, images, and other bundled assets
  shared/schemas/     Schemas shared by client and server
i18n/                  Locale messages
server/
  api/                Nitro API endpoints
  policies/           Server-side access conditions
  services/           Business logic and database operations
  validation/         Server request schemas
  db/                 Drizzle schema and PostgreSQL migrations
  routes/             Swagger UI and OpenAPI endpoints
scripts/
  seed-test-users.mjs Creates local test accounts (blocked in production)
public/                Static files such as favicon and robots.txt
RBAC.md                Detailed role and permission rules
```

## Development checks

```bash
npm run lint
npm run build
```

There is no automated test command currently defined in `package.json`.

## License

No license is currently specified in this repository.
