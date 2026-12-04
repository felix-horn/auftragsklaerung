---
paths:
  - "**/*.ts"
---

# TypeScript code

For every .ts file. Moved from CLAUDE.md on 04.12.2026.

## Conventions

- Comments describe what the code does now. Work that a later module does
  is marked `// TODO(Module 4.6): short description`, so a search for TODO
  lists all of it. Work that waits for an outside event names the event:
  `// TODO(when @hey-api/openapi-ts supports TypeScript 7): …`
  (orval.config.ts).
- Comment blocks of more than a few lines: one clause or short sentence
  per line, and a title in quotes above each part (`// "When a case
  fails"`), as in tests/component/policy-acceptance-cases.ts (04.12.2026,
  easier to scan). Short comments stay wrapped. Older blocks change when
  they are next rewritten.
- A comment that cites a POLICY.md rule says in plain English what the rule
  decides at that spot, then the ID in brackets as the pointer: "the
  urgency of the message alone, from escalation signals and a stated
  deadline (R-13)", never a bare "then R-13" or "(R-14 to R-16)". Code
  reads without POLICY.md; POLICY.md is for a rule's exact wording and
  edge cases. No rule titles: they are German, and some only name a topic
  (R-13 „Dringlichkeit“). Test names keep `R-15: <what happens>`, complete
  after the colon. Older comments were reworded in 4.7 (one comments-only
  commit); the older text in docs/decisions/ was not, new text follows the rule.
- Exported functions get a JSDoc comment (`/** … */`), so VS Code shows it
  on hover. New and rewritten functions get one; older functions when they
  are next rewritten, not for a rename.
- Functions are named with a verb (`normaliseOrderNumber`,
  `revealOrderOnlyToOwner`, `runErpStage`), values with a noun. Older names
  change when the function is next rewritten.
- Booleans start with `is` or `has`: variables, parameters, fields and
  functions that return one (`isOwnOrder`, `hasSameItems`,
  `isDeadlineQuoteMatch`). Names fixed by an outside format stay as they
  are (promptfoo's `pass`).
- No abbreviations in names, callback parameters included: `request`,
  `response`, `context`, `error`, `(order) => order.orderNumber`, never
  `req`, `res`, `ctx`, `err` or `(o) => …`; `(first, second)` for a sort
  comparator, `runIndex` or `index` for a counter. If the parameter's name
  would shadow the variable being assigned, the variable says which item
  it is: `const matchingCustomer = customers.find((customer) => …)`.
  Allowed: established acronyms (ERP, URL, JSON, API, `id`), names fixed
  by an outside format (promptfoo's `testIdx`, `process.env`) and
  src/3-erp/generated/ and mock-erp/generated/. Applies to the whole repo (renamed 26.10.2026); no
  linter checks it.

## Stack facts — verified, do not re-derive

- tsx and vitest strip types without checking them. `npx tsc --noEmit` is the only
  type check. tsconfig.json has no `include`, so it checks every .ts file in the
  repo, test files included.
