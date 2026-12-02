---
paths:
  - 'src/infra/llm/**'
  - 'src/app/api/chat/**'
  - 'src/core/standup/**'
---

# Standup AI

The conversation is a server-side state machine (`review → today → blockers → confirm`) in `src/core`. The LLM only phrases questions and extracts data through AI SDK tools. Provider selection: `LLM_PROVIDER` = `groq | mock | replay` (ADR-0002).

- Tool inputs and outputs are Zod schemas. `userId`/`workspaceId` come from the session, and any entity ID the model returns is checked for ownership before use.
- Extracted commitments and blockers are proposals until the user validates them.
- At most one follow-up question per step, aimed at a concrete same-day deliverable (ADR-0007).
- Enforce the DB quotas before calling the provider. Map a Groq `429` to a friendly "AI busy" message using `retry-after`.
- Render model output as Markdown with raw HTML disabled.
- Tests use `MockLanguageModel` or `LLM_PROVIDER=mock`. Real Groq runs only in the manual contract test.
- Check current AI SDK APIs with context7 before writing code: they change between majors.
