---
paths:
  - 'src/app/**'
  - 'src/components/**'
---

# UI and Next.js layer

`src/app` is a thin adapter layer: pages, Server Actions and Route Handlers validate input with Zod, call `src/core`, then render or respond.

- Components are Server Components by default. Add `"use client"` only for interactivity (chat, graph tooltips, forms).
- Reads: RSC call `core` services. Mutations: Server Actions + `useActionState`, sharing the Zod schema with the server, then revalidate.
- UI primitives come from shadcn on Base UI (`shadcn` skill). Use theme CSS variables, so both light and dark (the default) work.
- Next 16 differs from training data: read `node_modules/next/dist/docs/` for any API you touch.
- UI copy is English. Use the `GLOSSARY.md` terms in labels.
- Product, pages and dashboard: `docs/SPEC.md` §1.4–1.5.
