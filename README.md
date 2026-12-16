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
- [Tests](#tests)
- [Test accounts](#test-accounts)
- [Project structure](#project-structure)
- [NPM scripts](#npm-scripts)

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

These steps set up the **development** database and app on a new device. The test database is separate; see [Tests](#tests).

### Prerequisites

- Node.js 22.19 or later and npm (matching the current Nuxt engine requirement).
- Docker Desktop or another Docker Compose-compatible runtime for local PostgreSQL.
- A Supabase project with Storage enabled for image upload features.

### 1. Get the project and install dependencies

```bash
git clone <repository-url>
cd Workly
npm install
```

`npm install` also runs the Nuxt `postinstall` preparation hook.

### 2. Configure the development environment

Create `.env` in the project root. Use the local development database URL and your own Supabase project values:

```dotenv
DATABASE_URL=postgresql://workly:workly@localhost:5432/workly
JWT_SECRET=replace-with-a-long-random-development-secret
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-server-side-secret-key
SUPABASE_STORAGE_BUCKET=your-image-bucket
```

Keep `.env` private; it is ignored by Git. More details are in [Environment configuration](#environment-configuration).

### 3. Start the development database

With Docker running, start the local PostgreSQL 17 database:

```bash
docker compose up -d postgres
```

This uses port `5432` and persists development data in the `workly-postgres-data` Docker volume. Its connection string must match `DATABASE_URL` in `.env`:

```text
postgresql://workly:workly@localhost:5432/workly
```

### 4. Apply database migrations

```bash
npx drizzle-kit migrate
```

To add the sample local accounts, run `npm run db:seed:test-users` after the migrations.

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

## Tests

The project has Vitest unit and integration tests. Unit tests cover validation, utilities, and isolated server behavior. Integration tests send HTTP requests through the server handlers and use a dedicated PostgreSQL test database.

The development and test databases are separate:

| Database    | Compose file              | Port   | Data                                                                                  |
| ----------- | ------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Development | `docker-compose.yml`      | `5432` | Persistent Docker volume; configured by `.env` `DATABASE_URL`.                        |
| Tests       | `docker-compose.test.yml` | `5433` | Temporary container storage; Vitest applies migrations and clears rows between tests. |

On a new device, run the complete test suite with:

```bash
npm run test:all
```

This command starts the PostgreSQL test container, waits for it to become healthy, then runs all configured Vitest projects. It does not need the development database or its migrations, and it does not use `.env` `DATABASE_URL`. Docker must be running. The test container stays running after the tests; stop it with `npm run db:test:down` when finished. Starting it again later recreates its temporary database, and Vitest reapplies the migrations.

You can also run unit and integration tests separately. Integration tests require the test database to be running first:

```bash
npm run test:unit
npm run db:test:up
npm run test:integration
npm run db:test:down
```

`test:unit` needs no database. The `db:test:up` and `db:test:down` commands start and stop only the isolated test container. `test:integration` and `test:coverage` require that container to be running. `npm run test:run` runs all Vitest projects without starting Docker, and `npm test` starts Vitest in watch mode.

Do not point `TEST_DATABASE_URL` at the development database. Integration setup refuses database names that do not end in `_test`; the default is `workly_test` on port `5433`. In Windows PowerShell, if `npm` is blocked by the script execution policy, use `npm.cmd` in the same commands (for example, `npm.cmd run test:all`).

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

## NPM scripts

The commands below are defined in `package.json`. JSON does not allow inline comments, so each command's purpose is listed alongside it here.

| Command                       | What it does                                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `npm install` / `postinstall` | Installs dependencies; the `postinstall` hook prepares Nuxt automatically.                                                        |
| `npm run dev`                 | Starts the Nuxt development server.                                                                                               |
| `npm run build`               | Builds the app for production.                                                                                                    |
| `npm run generate`            | Generates a static version of the app.                                                                                            |
| `npm run preview`             | Serves the production build locally for preview.                                                                                  |
| `npm run lint`                | Checks the project with ESLint.                                                                                                   |
| `npm run lint:fix`            | Applies automatic ESLint fixes.                                                                                                   |
| `npm run format`              | Formats project files with Prettier.                                                                                              |
| `npm run format:check`        | Checks formatting without changing files.                                                                                         |
| `npm test`                    | Starts Vitest in watch mode; integration tests require the test database to be running.                                           |
| `npm run test:run`            | Runs all configured Vitest projects once; it does not start Docker, so integration tests require the test database to be running. |
| `npm run test:unit`           | Runs only unit tests; no database or Docker is needed.                                                                            |
| `npm run test:integration`    | Runs HTTP integration tests against PostgreSQL; start the test database first.                                                    |
| `npm run test:coverage`       | Runs all Vitest projects and prints code coverage; start the test database first.                                                 |
| `npm run test:all`            | Starts the test database, waits for readiness, and runs every configured test project with verbose output.                        |
| `npm run db:test:up`          | Starts the isolated PostgreSQL test container and waits until it is healthy.                                                      |
| `npm run db:test:down`        | Stops and removes the PostgreSQL test container.                                                                                  |
| `npm run db:seed:test-users`  | Seeds local demo users into the database from `.env`; blocked when `NODE_ENV=production`.                                         |
| `npx drizzle-kit generate`    | Generates a database migration from schema changes.                                                                               |
| `npx drizzle-kit migrate`     | Applies pending migrations to `DATABASE_URL`.                                                                                     |

## License

No license is currently specified in this repository.
