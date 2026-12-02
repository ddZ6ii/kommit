# GitHub OAuth only, plus an ephemeral demo user

Email/password would require an email provider (verification, reset) and DNS setup, which conflicts with the zero-cost constraint. The audience is developers and tech recruiters, so BetterAuth uses GitHub OAuth only, and a "Try the demo" button creates a throwaway user seeded with weeks of history, expiring after 24 h, whose AI answers are replayed (ADR-0002). A shared demo account was rejected because visitors would overwrite each other's data.

## Consequences

- Each environment needs its own GitHub OAuth App (callback URLs differ).
- BetterAuth can add email/password later without schema rework.
