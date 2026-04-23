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
- `vite` + `react` + `typescript` for web panels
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
