# LMS Monorepo

Monorepo scaffold for a modern learning management system. This repository groups backend, multiple web panels, shared UI, and supporting packages so teams can develop and ship features independently.

## What this project contains

- `apps/api` — Fastify + TypeScript backend API (authentication, routes, modules).
- `apps/admin-panel` — Next.js (Pages Router) admin web application.
- `apps/teacher-panel` — Next.js (App Router) teacher-facing web app.
- `apps/student-panel` — Next.js (App Router) student-facing web app.
- `packages/ui` — Shared UI primitives and styles consumed by the panels.
- `packages/config` — Shared design tokens and preset config used across apps.
- `packages/assets` — Central static assets and branding.
- `db` — Prisma schema, seeds and database bootstrap utilities.
- `scripts` — Utility scripts (e.g. asset syncers).

## Key features

- Monorepo layout with isolated workspaces for API and each frontend panel.
- Shared UI and config packages to enforce consistent look-and-feel.
- Fast developer experience using `pnpm` workspaces and `turbo` for task orchestration.
- Modern Next.js frontends split between Pages and App routers depending on panel needs.
- TypeScript across the stack for safer refactors and clearer APIs.
- Database schema and seeding with Prisma (see `db/schema.prisma`).

## Getting started (setup)

Prerequisites

- Node.js 18+ (or the version required by your apps)
- pnpm (for workspace-aware installs)

Install dependencies

```bash
pnpm install
```

Run the monorepo in development

```bash
pnpm dev
```

Run a single workspace (examples)

```bash
pnpm --filter @lms/admin-panel dev
pnpm --filter @lms/teacher-panel dev
pnpm --filter @lms/student-panel dev
pnpm --filter @lms/api dev
```

Build for production (example)

```bash
pnpm build
```

Notes

- Environment variables: each app may require environment variables. Check the respective `env` or `env-bootstrap` files in `apps/*` and `api` for required keys.
- Database: the `db` package contains Prisma schema and seed scripts. Run migrations/seeding as your workflow requires.
- Lint/test: individual packages may expose `lint`, `test`, and `format` scripts — run them per-package or via workspace filters.

If you'd like, I can add package-specific setup steps, example `.env` files, or CI instructions next.
