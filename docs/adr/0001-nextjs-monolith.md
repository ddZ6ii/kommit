# Next.js monolith, no separate API service

Kommit ships as one Next.js app and one Docker image: RSC read through `src/core`, Server Actions and Route Handlers are thin adapters. A Vite SPA plus a separate Hono API (two images behind a gateway, as the inherited CI/VPS docs assumed) was rejected: there is one client and one developer, so decoupling would buy two deploys, a proxy and shared auth cookies for no present benefit. The escape hatch is the `core/` + `infra/` split: they carry zero Next imports, so they can be lifted into a standalone service if a second client (CLI, Slack bot) ever needs one; until then `app/api/v1/*` route handlers can serve it.

## Consequences

- One image tagged `kommit:dev-<sha>` / `kommit:vX.Y.Z` / `kommit:latest`, deployed with the VPS "dynamic app" pattern. The `frontend-*` / `api-*` tags in the inherited docs are obsolete.
- No TanStack Query or TanStack Form: RSC cover reads, Server Actions with `useActionState` + Zod cover the few forms.
