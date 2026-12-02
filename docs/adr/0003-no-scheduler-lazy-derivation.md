# No scheduler: time-based state is derived lazily

Two rules look like cron jobs: a standup left `in_progress` becomes `abandoned` after midnight (user timezone), and demo users are purged 24 h after creation. Next.js has no scheduler and the VPS procedure has no slot for one, so neither is a job. `abandoned` is computed when a standup is read (`in_progress` and `date < today` in the user's tz), as a pure function in `src/core`. Expired demo users are deleted at each demo creation and at app startup.

## Consequences

- An `abandoned` status may never be written to the DB; read it through the core function, never through the raw column.
- Expired demo rows linger until the next demo login or restart, which is acceptable.
