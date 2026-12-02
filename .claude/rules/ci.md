---
paths:
  - '.github/**'
  - 'Dockerfile'
  - 'docker-compose*.yml'
  - 'compose*.yml'
  - '.trivyignore'
  - '.releaserc*'
---

# CI/CD and deployment

Pipeline shape and image tags: `docs/SPEC.md` §6. Deployment constraints: ADR-0004 and ADR-0005.

Gitignored reference docs, which come from another project (two images, husky, `frontend-`/`api-` tags) and must be adapted to the monolith:

- `.private/deployment/vps-setup.md` — VPS, Caddy, webhook deploys; Kommit follows the "dynamic app" pattern (§12.1)
- `.private/ci-cd/ci-cd-workflow.md` — workflows and job graph
- `.private/ci-cd/semantic-release.md` — release config, commitlint
- `.private/audits/audit-github-actions.md` — zizmor
- `.private/audits/audit-deps.md` — audit-ci
- `.private/audits/audit-docker-images.md` — Trivy
- `.private/licences/check-licences.md` — license-checker-rseidelsohn

Rules:

- Image tags match the webhook patterns exactly: `dev-<short-sha>`, `vX.Y.Z`, `latest`.
- Path filters live on jobs. Workflow-level `paths:` would leave required checks pending forever.
- Pin third-party actions by commit SHA (zizmor).
- Keep hosts, IPs and secrets in `.private/` and GitHub secrets only.
