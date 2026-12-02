# Pluggable LLM provider: groq, mock, replay

The project must stay free, so the only LLM is Groq's free tier, whose quota is shared by every visitor. The LLM sits behind a port selected by `LLM_PROVIDER`: `groq` for real users, `mock` (scripted) for dev, CI and E2E, and `replay` (recorded conversations) for demo users. Demo visitors and the test suite therefore never spend quota; only signed-in GitHub users reach Groq, capped by per-user daily quotas stored in the DB.

## Consequences

- Never call Groq from CI. A real-Groq contract test exists only as a manual run.
- The model name comes from `LLM_MODEL`; the AI SDK keeps a provider switch to a one-line change.
