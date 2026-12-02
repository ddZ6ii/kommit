---
paths:
  - 'src/core/**'
---

# Domain core

`src/core` is pure TypeScript: it imports only other `core` modules, Zod and `date-fns`. Persistence, LLM and clock reach it through ports (interfaces) that `src/infra` implements and callers inject. That keeps it extractable (ADR-0001) and unit-testable without containers.

- Work test-first with the `tdd` skill: a failing Vitest test goes red before any implementation. Coverage on `core` stays at 90%+.
- Use the domain terms from `GLOSSARY.md` in names (`Commitment`, `carryOver`, `keptRate`).
- Business dates are calendar dates in the user's timezone. Take `now` and `timezone` as arguments, so tests stay deterministic.
- Time-based states (abandoned standup, demo expiry) are derived by functions here (ADR-0003).
- Business rules: `docs/SPEC.md` §1.3.
