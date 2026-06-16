# LMS Monorepo

Monorepo scaffold for a modern learning management system with:

- `apps/api`: backend API server
- `apps/admin-panel`: administrator web app
- `apps/teacher-panel`: teacher web app
- `apps/student-panel`: student web app
- `packages/ui`: shared UI package for future cross-panel components

## Stack

- `pnpm` workspaces
- `turbo` for task orchestration
- `next.js` + `react` + `typescript` for all web panels (admin uses the Pages Router; teacher & student use the App Router)
- `fastify` + `typescript` for the API server

## Getting started

```bash
pnpm install
pnpm dev
```

Run a single workspace:

```bash
pnpm --filter @lms/admin-panel dev
pnpm --filter @lms/teacher-panel dev
pnpm --filter @lms/student-panel dev
pnpm --filter @lms/api dev
```
