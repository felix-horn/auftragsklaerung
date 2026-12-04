# ERP contract (Module 4.5)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

The ERP team owns the contract. Its source is their OpenAPI document,
contracts/erp-api.json (OpenAPI 3.1, invented in the style springdoc-openapi
generates; version 1.1.0). Checked in a scratch copy with Node 24.21.0,
TypeScript 7.0.2, zod 4.5.4, orval 8.44.0.

- Chain: contracts/erp-api.json → orval (orval.config.ts, `npm run
  erp:generate`) → src/3-erp/generated/erp-api.ts (Zod schemas, orval's names:
  operationId plus status code, e.g. GetOrder200Response) →
  src/3-erp/erp-contract.ts (our names: customerSchema, orderSchema,
  customerNotFoundSchema, orderNotFoundSchema, missingEmailSchema; types
  Customer, Order). In src/, only erp-contract.ts knows orval's names.
- The mock's side: the same document → a second orval target →
  mock-erp/generated/erp-api.ts, identical to src/3-erp/generated/erp-api.ts.
  mock-erp/ uses orval's names directly (no rename file: it needs only
  the schemas for its seed and its server test). Two copies on purpose: in
  production the ERP team generates its side on its own; neither side
  imports the other's code.
- What becomes a check: `pattern` (.regex), `format: date` (z.iso.date()),
  `format: email`, `enum`, `type: ["string", "null"]` (.nullable()),
  `required`. What doesn't: `description` (.describe() text only),
  `example`, `servers`, `tags`, `summary` (a JSDoc line).
- Each documented 404 has its own schema whose `error` allows exactly one
  text (CustomerNotFoundResponse, OrderNotFoundResponse), so the generated
  404 schemas tell a missing customer or order record from any other 404 (wrong base URL,
  another server's error page).
- Generator: orval, chosen in 4.5 after testing the candidates against
  TypeScript 7.0.2 and zod 4.5.4 (@hey-api/openapi-ts crashes on TypeScript 7,
  openapi-typescript refuses its peer range, openapi-zod-client writes Zod 3,
  typed-openapi disables type checking on its output, kubb needs more setup).
  The switch to hey-api, once it supports TypeScript 7, is a TODO in
  orval.config.ts.
- Checks: mock-erp/server.test.ts (every documented answer of the mock
  against the generated schemas; one case per request in `answerCases`,
  and since 04.12.2026 a test that reads contracts/erp-api.json and fails
  when the document lists an answer no case checks, or a case checks one
  it no longer lists: the cases are written by hand, so a new answer
  went untested before. Mutations, once in a scratch copy: a 500 added
  to the document, a case removed, a request that doesn't fit its path
  template; each failed exactly one test); CI step "Generated code matches
  contracts/" (regenerates and fails on any difference in src/3-erp/generated/
  or mock-erp/generated/).

When the ERP team sends a new version of the document:

1. Replace contracts/erp-api.json with it as a whole; never edit it by
   hand. Its `info.version` names the version.
2. `npm run erp:generate`, then `git diff src/3-erp/generated/`: that diff is the
   change in Zod terms. Read it before anything else. mock-erp/generated/
   shows the same diff.
3. `npx tsc --noEmit`. A renamed operation or status code changes orval's
   names: fix the imports in src/3-erp/erp-contract.ts (our side) and in
   mock-erp/data-schema.ts and mock-erp/server.test.ts (the mock's side). A
   renamed or removed field then shows up in the code that uses Customer or
   Order.
4. Decide what the diff means beyond compiling. A new field is ignored until
   a step uses it. A new enum value (e.g. an order status) or a field that
   may now be null can need a rule: if it changes what the clerk sees, it is
   a POLICY.md question for Felix before any code.
5. `npm test`. A failing mock-erp/server.test.ts means the mock no longer
   answers as the document says: fix mock-erp/server.ts; if its last
   test fails, the document lists an answer no case checks (or drops one
   a case still checks): add or remove the case in `answerCases`, and the
   answer in server.ts. A failing mock-erp/data.test.ts means the seed has to follow: fix
   mock-erp/data.json. A failing tests/integration/erp-client.test.ts means
   the client's reading of the answers changed.
6. Commit the document, both generated files and every fix together, so
   one commit is one contract version. CI then runs the generation check.
