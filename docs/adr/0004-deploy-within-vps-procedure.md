# Deploy inside the existing VPS procedure, extending only the app's compose files

The VPS deploy procedure (webhook → deploy script → `docker compose pull && up`, sudoers whitelist, Caddy) is shared infrastructure and must stay untouched. Everything Kommit needs beyond the "dynamic app" pattern lives in its own compose files: a one-shot `migrate` service (same image, `prisma migrate deploy`) that the app `depends_on` with `service_completed_successfully`; a healthcheck on `/api/health` (liveness only, so a DB outage cannot cause a restart loop); and, in prod, a `db-backup` service with a daily `pg_dump`.

## Considered options

- Migrating in the container entrypoint: rejected, because a failed migration becomes a restart loop (`restart: unless-stopped`) instead of a clean stop.
- Migrating in the deploy script: rejected, because it changes shared scripts and the sudoers whitelist.

## Consequences

- The image ships the Prisma CLI and `prisma/migrations`, since `migrate` runs from it. This adds to the image size and the Trivy scan surface.
- Every migration is backward compatible (expand/contract): the old container keeps serving while the new one migrates.
