---
paths:
  - 'src/infra/**'
  - 'prisma/**'
---

# Infrastructure adapters

`src/infra` implements the ports declared in `src/core`: Prisma repositories, LLM providers, BetterAuth config, rate limiter and logger.

- Every query is scoped by `workspaceId`/`userId` from the session, so one user never reads another's rows.
- Migrations are backward compatible, expand then contract across releases: the previous container keeps serving while `migrate` runs (ADR-0004). Generate them with `prisma migrate dev` and commit the SQL.
- Repositories get integration tests against real Postgres (Testcontainers); see `.claude/rules/testing.md`.
- Log with the shared `pino` logger as structured JSON, never with `console.log`.
- Data model: `docs/SPEC.md` §2.2.
