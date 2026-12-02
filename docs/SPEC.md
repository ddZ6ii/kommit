# Kommit — Project Spec

> Entry point for any new session. Read this first, then `AGENTS.md`.
> Every decision below was taken in the initial design interview (2026-12-02). Do not re-litigate a decision without new evidence; if one must change, update this file and add an ADR in `docs/adr/`.

## 1. Product

**Kommit** is an AI-guided daily standup tracker for developers. The developer answers the 3 standup questions in a guided AI conversation; answers become **commitments** they validate; a GitHub-style contribution graph shows how reliably they keep them over time.

- **Context:** portfolio project. Solo use first, data model ready for teams.
- **Audience:** developers (users) and tech recruiters (demo visitors).
- **Constraint:** **zero paid services.** Groq free tier, open-source libs, existing VPS, public GitHub repo (unlimited Actions), public Docker Hub image.
- **UI language:** English, no i18n. The AI replies in the user's language.

### 1.1 Core loop

```
Standup day D                          Standup day D+1
─────────────                          ───────────────
"Today?" ─► AI extracts ─► proposed commitments
                             │ user validates / edits / deletes
                             ▼
                        Commitment [open]
                             │  AI: "Yesterday you committed to X — done?"
                             ▼
              done | partial | not_done | dropped
                     │
       partial/not_done ─► one-click carry-over to D+1 (carriedFromId)

"Blockers?" ─► AI extracts ─► Blocker (optionally linked to a commitment)
```

- The "yesterday" step is **driven by open commitments** (the accountability loop), not by a free question.
- A **commitment = a deliverable finishable today**. It is not a feature. Multi-day work is a **Goal**: commitments link to it optionally.
- The AI may ask **at most one follow-up per step** to make a vague answer concrete ("What will be done by tonight?").

### 1.2 Guided conversation

A server-side state machine drives the conversation: `review → today → blockers → confirm`.

- Extraction happens **during** the conversation through AI SDK tool calls (structured output validated with Zod).
- A side panel shows the extracted commitments and blockers live, built from the message tool parts (no global state).
- Extracted items stay **proposals** until the user validates them.

### 1.3 Business rules

| Rule                         | Decision                                                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| One standup per user per day | `@@unique[userId, date]`. `date` is a `DATE` computed in the user's timezone                                                                  |
| Unfinished standup           | Resumable the same day. After midnight (user tz) it is **derived** as `abandoned` when read (no cron). Already validated commitments are kept |
| Backfilling a missed day     | **Not allowed.** Unreviewed commitments are reviewed at the next standup                                                                      |
| Editing a commitment         | Text editable while `open`. Status set during next-day review, or manually from the day-detail panel. No version history                      |
| Due date                     | Always the standup day (no multi-day commitments, use Goals)                                                                                  |
| Goals                        | `active → done/archived`. The AI suggests linking a commitment to an active goal or creating one. Closed manually, or proposed by the AI      |
| Weekends                     | Shown greyed out. `workdays` setting (Mon–Fri by default) excludes non-workdays from stats and streaks                                        |
| Timezone                     | Detected via `Intl` at onboarding, stored on `User`. All business dates are `DATE` in that tz                                                 |

### 1.4 Dashboard

```
┌ KPI: 7d kept % · 30d kept % · standup streak · open blockers (> N days flagged) ┐
├ Contribution graph: last 12 months (or since signup, min 12 weeks)               ┤
│   cell intensity = % commitments kept that day (4 levels + "no standup")         │
│   tooltip "Dec 2 · 3/4 kept" · click → day detail panel                          │
├ Current week: commitment list                                                    ┤
└ Day detail panel: commitments + statuses, blockers, read-only transcript        ┘
```

- **Own color palette** (not GitHub green). Hand-made grid (CSS grid + `date-fns`), no calendar library.
- Mobile: usable (the graph scrolls horizontally). Desktop first.
- Light and dark themes, **dark by default**.

### 1.5 Pages

| Route         | Purpose                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `/`           | Landing: pitch, contribution graph visual, "Sign in with GitHub", "Try the demo" |
| `/onboarding` | First login: timezone (prefilled), workdays → `/standup`                         |
| `/dashboard`  | KPIs + graph + week + day detail                                                 |
| `/standup`    | Today's chat. Resumes if `in_progress`, read-only if `completed`                 |
| `/goals`      | Active/done goals + detail (days worked, kept rate)                              |
| `/settings`   | Timezone, workdays, JSON export, delete account                                  |
| `/privacy`    | What is stored, text sent to Groq                                                |

- After login: `/standup` if today is a workday and the standup isn't done, otherwise `/dashboard`.
- Nav shows a "Standup pending" badge. **No reminders at MVP.** Web Push is in the backlog.
- Demo banner: "Demo mode — AI responses are replayed · data deleted in 24h · Sign in with GitHub to try for real".

### 1.6 Auth & demo

- **BetterAuth, GitHub OAuth only** at MVP (no email/password, so no email infra). A separate GitHub OAuth App per environment (staging/prod).
- **Ephemeral demo:** "Try the demo" creates a temporary user (`isDemo`, `demoExpiresAt = now + 24h`), seeded with several weeks of history. The AI is **replayed** from recorded scripts (never calls Groq). Expired demo users are purged **lazily** at each demo creation and at app startup (no cron).

## 2. Architecture

**Next.js monolith** (App Router, Next 16), one Docker image. Rationale: one client, one dev, so a decoupled API would be cost without benefit. A future CLI or Slack bot can use `app/api/v1/*` route handlers, and `core/` + `infra/` can be extracted into a service if ever needed. See ADR.

```
src/
  core/    pure domain: standup state machine, services (commitments, blockers,
           goals, stats/streaks, tz rules), ports (LLM, repositories).
           ZERO imports from next/*, prisma, ai SDK providers. TDD here.
  infra/   adapters: Prisma repositories, LLM adapters (groq | mock | replay),
           BetterAuth config, rate limiter, logger
  app/     Next: RSC pages, Server Actions, Route Handlers — thin adapters:
           validate (Zod) → call core → render/respond
  components/  UI (shadcn on Base UI)
prisma/    schema + migrations
e2e/       Playwright specs
```

### 2.1 Stack

| Concern    | Choice                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router), React 19, TypeScript, `output: "standalone"`                     |
| UI         | shadcn/ui (Base UI), Tailwind v4                                                          |
| Reads      | RSC → `core` → Prisma (no client data layer, **no TanStack Query**)                       |
| Mutations  | Server Actions + `useActionState` + Zod (same schema client/server). **No TanStack Form** |
| Chat       | Vercel AI SDK (`ai`, `@ai-sdk/groq`): `useChat` ↔ `POST /api/chat` (`streamText` + tools) |
| Auth       | BetterAuth (GitHub OAuth), `/api/auth/[...all]`                                           |
| DB         | PostgreSQL + Prisma ORM                                                                   |
| Dates      | `date-fns` + `@date-fns/tz`                                                               |
| Validation | Zod everywhere at boundaries                                                              |
| Logs       | `pino`, structured JSON to stdout (`docker logs`)                                         |
| Tooling    | Vite+ (`vp`), pnpm, Oxlint, Oxfmt                                                         |
| Tests      | Vitest, React Testing Library, Playwright, Testcontainers                                 |

### 2.2 Data model (sketch)

```
User         BetterAuth fields + timezone, workdays[], isDemo, demoExpiresAt?
Account/Session/Verification   (BetterAuth)
Workspace    (personal workspace created at signup — team-ready)
Membership   userId, workspaceId, role
Standup      workspaceId, userId, date DATE, status in_progress|completed|abandoned,
             step review|today|blockers|confirm, @@unique[userId, date]
Message      standupId, role, parts JSON (AI SDK UIMessage format)
Commitment   workspaceId, userId, text, status open|done|partial|not_done|dropped,
             dueDate DATE, carriedFromId?, goalId?, createdInStandupId, reviewedInStandupId?
Blocker      workspaceId, userId, text, commitmentId?, resolvedAt?
Goal         workspaceId, userId, title, status active|done|archived, closedAt?
UsageQuota   userId, date DATE, standupCount, messageCount
```

`abandoned` is derived when read (in_progress + date < today in the user's tz), not written by a job.

### 2.3 Technical routes

| Route                | Response                                                                           |
| -------------------- | ---------------------------------------------------------------------------------- |
| `GET /api`           | `{ name, version, endpoints[] }` (API index)                                       |
| `GET /api/health`    | `{ status: "ok", uptime, timestamp }`, used by the Docker healthcheck (liveness)   |
| `GET /api/db-health` | `{ status, latencyMs }`, **502** if DB unreachable. Rate-limited, no error details |
| `POST /api/chat`     | AI SDK UI message stream                                                           |
| `/api/auth/[...all]` | BetterAuth                                                                         |

`version` = `APP_VERSION` env, injected at Docker build (`dev-<sha>` staging, `vX.Y.Z` prod, `dev` locally). **Do not read it from `package.json`**: on `dev` it would show the last release, not the running commit.

## 3. AI / LLM

- **Provider:** Groq free tier via AI SDK. Model set by env `LLM_MODEL` (check Groq's current catalog for a model with reliable tool calling).
- **`LLM_PROVIDER`** = `groq` | `mock` (scripted, dev/CI/E2E) | `replay` (demo users).
- **Quota protection** (the risk is exhausting the shared free quota):
  - App quotas in DB: 1 standup/day/user, max 20 messages/standup.
  - In-memory sliding-window rate limit per IP on AI and health routes. It resets on deploy, which is fine for a single instance. **It breaks if we ever scale to multiple instances.**
  - Groq `429` → friendly "AI busy, retry in X min" (read `retry-after`), never a crash.
- **Prompt-injection hygiene:**
  - Tools never trust LLM-supplied `userId`/`workspaceId`: these come from the session.
  - Any entity ID proposed by the LLM is ownership-checked.
  - Tool I/O is validated with Zod.
  - LLM output is rendered as Markdown **without raw HTML**.

## 4. Security & privacy

- Strict CSP from day 1 (nonce via Next proxy), `frame-ancestors 'none'`. HSTS is handled by Cloudflare.
- Delete account (full cascade) + JSON export in `/settings`.
- `/privacy` states honestly that standup text is sent to Groq.
- `.private/` is gitignored: never copy infra details (hosts, IPs, secrets) into tracked files.

## 5. Testing (TDD, red → green → refactor)

```
          ┌─────────────┐  Playwright E2E — LLM_PROVIDER=mock, real Postgres
          │  ~10 specs  │  demo login, full standup, D+1 review, dashboard, goals
          ├─────────────┤
          │ Integration │  Vitest project "integration": infra/ repos, route handlers,
          │             │  server actions — real Postgres via Testcontainers
          ├─────────────┤
          │    Unit     │  Vitest project "unit": core/ (state machine, stats, tz,
          │  (majority) │  carry-over) + RTL client components
          └─────────────┘
```

- Testcontainers: one DB per Vitest worker, truncate between tests.
- LLM: AI SDK `MockLanguageModel` (unit/integration), `LLM_PROVIDER=mock` (E2E). An optional manual contract test against real Groq, **never in CI**.
- Coverage: **90% threshold on `core/` only**, no global threshold.
- **Selective runs:**
  - Vitest `--changed origin/dev`, which selects tests by import graph.
  - **Verify** the Testcontainers `globalSetup` doesn't boot Postgres when no integration test is selected.
  - Full suite always runs on `dev` and `main`.

## 6. Git, hooks, CI/CD

- **Branches:** `dev` ↔ staging, `main` ↔ production. Linear history.
  - See `.private/versioning/github-branching-strategy.md` and `.private/versioning/github-linear-history-workflow.md`.
- **Commits:** Conventional Commits, enforced by commitlint.
- **Hooks (Vite+, `.vite-hooks/`, not husky):**
  - `pre-commit`: `vp staged` (format + lint staged files) + `vitest related` on changed files.
  - `commit-msg`: commitlint.
- **Repo and Docker Hub image: public.** A dedicated Docker Hub repo `kommit`.

```
ci.yml (push any branch ≠ dev, PR → dev)
  detect-changes (job-level filters — NEVER workflow-level `paths:`, it blocks required checks)
  code-quality ─┬─ check-licences (license-checker-rseidelsohn)
                ├─ audit-deps (audit-ci)
                ├─ audit-actions (zizmor)
                ├─ test-unit         vp test --changed (full on dev/main)
                ├─ test-integration  Testcontainers
                ├─ test-e2e          only on PR→dev, push dev, push main; skipped for docs-only
                └─ build             next build (not gated on tests, fail fast)

staging.yml (push dev)
  ci → docker build (APP_VERSION=dev-<sha>) → Trivy (fail HIGH/CRITICAL) → push kommit:dev-<sha>
     → HMAC-signed webhook deploy-kommit-staging

release.yml (push main)
  ci → semantic-release (package.json + CHANGELOG) → build (APP_VERSION=vX.Y.Z) → Trivy
     → push kommit:vX.Y.Z + kommit:latest → sync dev
  production deploy = manual signed hook (from the local machine)
```

Reference docs: `.private/ci-cd/ci-cd-workflow.md`, `.private/ci-cd/semantic-release.md`, `.private/audits/*`, `.private/licences/check-licences.md`. They come from another project (two images, husky, `frontend-`/`api-` tags): **adapt them to the monolith.**

### 6.1 Deployment (VPS procedure must be respected)

- **"Dynamic app" pattern** of `.private/deployment/vps-setup.md` §12.1: the app container on `caddy_net` + Postgres on `kommit_<env>_internal` (`internal: true`).
- Additions are allowed **only in the app's own compose files**. Deploy scripts, hooks, sudoers and Caddy stay untouched:
  - `migrate` one-shot service (same image, `prisma migrate deploy`). The app `depends_on: migrate: condition: service_completed_successfully`.
  - Docker `healthcheck` on `/api/health` (not db-health: a DB outage must not cause a restart loop).
  - Prod only: `db-backup` service (e.g. `prodrigestivill/postgres-backup-local`), daily `pg_dump`, 7-day retention. No backup on staging.
- **Migrations must be backward compatible** (expand/contract): the old version keeps running during rollout.
- Staging sits behind Caddy basic auth. This is compatible with the GitHub OAuth callback.
- **Verify at the first deploy:** the app container reaches Groq and GitHub through `caddy_net` (the internal network has no egress).

## 7. Agentic workflow & docs layout

```
CLAUDE.md          @AGENTS.md + Claude-only rules (no attribution)
AGENTS.md          short: pitch, vp/pnpm commands, architecture rules, pointers
                   (VITE PLUS / nextjs-agent-rules blocks are generated — don't edit)
docs/SPEC.md       this file
docs/adr/NNNN-*.md structural decisions (context → decision → consequences)
.claude/rules/     path-scoped rules (frontmatter `paths:`)
  core.md      src/core/**                        pure domain, TDD mandatory
  infra.md     src/infra/**, prisma/**            expand/contract migrations, repos
  ai.md        src/infra/llm/**, src/app/api/chat/**  tools, session-scoped IDs, mock/replay
  ui.md        src/app/**, src/components/**      RSC by default, shadcn/Base UI
  testing.md   **/*.test.ts(x), e2e/**            pyramid, Testcontainers, LLM mocks
  ci.md        .github/**, Dockerfile, compose    tags, zizmor, Trivy, VPS procedure
```

- Spec → GitHub issues as vertical slices (`prd-to-issues`).
- One issue = one branch from `dev`, TDD (`tdd` skill), PR → `dev`, `/code-review`.
- Parallel sub-agents only for independent slices.
- Commands: `vp run dev|build|start` (never `vp dev`/`vp build`, which start Vite, not Next), `vp check`, `vp test`.

## 8. Roadmap (tracer bullets — each phase deployed to staging)

| Phase                     | Scope                                                                                                                                                                                                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **P0 Walking skeleton**   | Restructure into `src/{core,infra,app}`. Fix `CLAUDE.md` → `@AGENTS.md`. Write ADRs + `.claude/rules/` and adapt the `.private` docs. Prisma + Postgres (local compose). `/api`, `/api/health`, `/api/db-health` (TDD). Standalone Dockerfile. `ci.yml` + `staging.yml`. **First real staging deploy** |
| **P1 Auth**               | BetterAuth GitHub, personal workspace, onboarding (tz, workdays)                                                                                                                                                                                                                                       |
| **P2 Standup (mock LLM)** | State machine, `/api/chat` + `useChat`, extraction tools, live panel, validation → Commitments/Blockers                                                                                                                                                                                                |
| **P3 Real AI**            | Groq adapter, DB quotas, in-memory rate limit, 429 handling, single follow-up                                                                                                                                                                                                                          |
| **P4 D+1 loop**           | Review of yesterday's commitments, statuses, carry-over, Goals                                                                                                                                                                                                                                         |
| **P5 Dashboard**          | Contribution graph, KPIs, week view, day detail + transcript                                                                                                                                                                                                                                           |
| **P6 Demo**               | Ephemeral user, multi-week seed, replay provider, lazy purge                                                                                                                                                                                                                                           |
| **P7 Release v1.0.0**     | `release.yml`, prod deploy + backups, landing, privacy, settings (export/delete), CSP                                                                                                                                                                                                                  |

Versioning: semantic-release from `0.x`. `v1.0.0` at the end of P7.

### Backlog (post-MVP)

Web Push reminders · email/password auth · team mode (invitations, manager view) · off-VPS backups · goal charts · public API `v1` / CLI.

## 9. Known doc fixes (do in P0)

- `CLAUDE.md` does not import `AGENTS.md`, so Claude Code currently ignores the Vite+ rules and the `.private/` index.
- `AGENTS.md` points to `.private/deployment/semantic-release.md`, but the file is in `.private/ci-cd/`.
- `.private/NOTES.md`: the `audit-actions (zizmor)` link points to `audit-docker-images.md` instead of `audit-github-actions.md`. Image names `frontend-*`/`backend-*` are obsolete (monolith → `kommit:<tag>`).
- `.private/ci-cd/*` mention husky. This project uses Vite+ hooks.

## 10. Open verifications

- Current Groq models with reliable tool calling, and the free-tier limits.
- Vitest/Testcontainers: `globalSetup` behavior with `vitest --changed`.
- Egress from the app container through `caddy_net` on the VPS.
- Prisma + Next 16 standalone output: the engine/binary files copied into the image.
