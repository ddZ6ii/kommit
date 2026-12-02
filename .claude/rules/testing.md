---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - 'e2e/**'
  - 'vitest.config.*'
  - 'playwright.config.*'
---

# Tests

The pyramid is mostly unit tests on `src/core`, then integration tests on `src/infra` and route handlers, then about ten Playwright journeys (`docs/SPEC.md` §5).

- Vitest projects: `unit` (core and client components with React Testing Library) and `integration` (real Postgres via Testcontainers, one DB per worker, truncate between tests).
- E2E runs with `LLM_PROVIDER=mock` against a real DB, so runs are deterministic.
- Each test asserts behaviour through public interfaces, named after the rule it proves (`carries over a partial commitment`).
- Run `vp test` (all) or `vp test --changed` (affected only). Inspect tooling with `vp help`.
