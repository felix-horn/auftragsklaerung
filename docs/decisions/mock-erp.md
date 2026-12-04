# Mock ERP (Module 4.3)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

Stands in for the company's ERP. Built in 4.3; our ERP client calls it from
4.5 on. Every fact below was checked in a scratch copy (Node 24.21.0, zod
4.5.4) or on Felix's Mac.

- mock-erp/README.md (04.12.2026, Felix's request): how the mock is
  built, from contracts/erp-api.json through the generated schemas,
  data-schema.ts and data.json to server.ts and main.ts, with the check
  for each step and the seed's customers and what needs them.
- Files (as of 4.5): mock-erp/generated/erp-api.ts (the contract, the
  mock's own copy generated from contracts/erp-api.json; see ERP contract
  (Module 4.5)); mock-erp/data-schema.ts (the seed file's rules: the contract plus
  lower-case addresses and nothing twice; 9 tests in data-schema.test.ts,
  moved from src/erp-contract.test.ts in 4.5); mock-erp/data.json (the
  seed); mock-erp/data.test.ts (the seed against data-schema.ts, so
  `npm test` and CI catch a broken seed without starting the server);
  mock-erp/server.test.ts (the mock's answers against the contract, 4.5); mock-erp/server.ts (`createMockErp(data)`, routes only, so tests can
  start it with data of their own); mock-erp/main.ts (`npm run erp`: checks
  data.json, refuses to start on a violation with exit code 1, listens on
  127.0.0.1:4100).
- Endpoints, read-only:
  - `GET /customers?email=<address>` → 200 the customer; 404 `no customer with
    this contact address`; 400 `query parameter email is required`.
  - `GET /orders/<orderNumber>` → 200 the order; 404 `no order with this
    number`.
  - Anything else → 404 `no such endpoint`. The different 404 texts let the
    client tell a missing customer or order record from a wrong base URL. Since 4.5 the
    OpenAPI document allows exactly one text per documented 404, so the
    client reads them through the generated Zod schemas.
  One customer record or 404, not a list: the contract allows at most one customer per
  address.
- No business rule in the mock: it answers like an ERP to our service
  account. The address match is exact (lowercasing the sender is R-14, our
  code), "A-" is never added (R-15, our code), and every order goes to every
  caller (R-16, our code). Those rules are in src/3-erp/erp-stage.ts (ERP stage
  rules (Module 4.4)).
- Contract, Felix's decisions (4.3, by committing the recommendation): three
  order statuses, `in_progress` / `shipped` / `delivered` (POLICY.md's
  in Bearbeitung / versandt / geliefert; storniert and teilgeliefert have no
  rule that uses them); `promisedDeliveryDate` may be null (R-17: "einen
  zugesagten Liefertermin hat"); an address belongs to at most one customer
  (POLICY.md v1.5, Bekannte Lücken).
- Contract, method (4.3): one order shape per status (discriminated union: in
  progress has `shippedOn: null`, shipped and delivered have a date); dates
  `YYYY-MM-DD`; addresses in lower case; numbers in R-09's format; no
  customer number, address or order number twice; a field only where a rule
  uses it (no names, no order items). Changed in 4.5: the OpenAPI document
  describes one flat order (status and shippedOn are not tied), and lower
  case and "nothing twice" are rules of the seed file only
  (mock-erp/data-schema.ts).
- Seed: K-51320 (einkauf@ and l.vogt@kessler-fluidtechnik.example) owns
  A-44821 (in progress, promised 2026-11-06) and A-44100 (delivered, shipped
  2026-10-07). K-58047 (bestellung@wendt-maschinenbau.example) has no
  orders. Reasons: E-06 names both orders (A-44821 asked about and not yet
  shipped; A-44100 delivered, background under R-08, so the label leaves it
  out). Done-when: E-06 from a Kessler address → A-44821's status; from
  Wendt's → „Kein Auftrag mit dieser Nummer für diesen Kunden.“ The promise
  date serves R-17 both ways, depending on the lookup date passed in (a
  lookup on 2026-11-05 or on the promised day 2026-11-06: not overdue; on
  2026-11-07 or later: overdue, POLICY.md v1.9). An unknown
  sender is by definition not in the file.
- Seed for 4.8's policy cases: K-58316
  (purchasing@halvorsen-hydraulics.example) owns A-52140 (in progress,
  promised 2026-12-03), for E-16; K-63370 (einkauf@moorfeld-armaturen.example)
  owns A-52880 (in progress, promised 2026-12-10), for E-08. The order
  numbers come from the emails' texts. The customer numbers are invented, not
  E-16's „K-90233“ or E-08's „66017“: the pipeline never reads a customer
  number from the text (R-14), and 66017 is quoted in POLICY.md. Both
  promises lie after the cases' lookup day, 2026-11-19, so only the
  cancellation can raise the urgency (R-17).
- What the seed covers: the client (4.5), the entry point (4.7) and the
  policy cases (tests/component/policy-acceptance-cases.ts, 4.8). The R-14 to R-17
  situations are tested with in-memory fakes in vitest (4.4, 4.6).
- Mock data and the golden set: a customer or order record must not change when a golden
  label changes. Order numbers from an email's text are allowed (the company's
  orders exist whatever we label); customer or order records derived from labels are not. No
  sender address is built from a signature, and POLICY.md's example customers
  are not reused. Names and numbers were checked against golden texts,
  labels, POLICY.md and tests.
- Zod 4.5.4: `z.iso.date()` rejects "23.10.2026" and "2026-02-30";
  `z.email()` accepts ASCII only, so `.lowercase()` (no A–Z) covers every
  address it accepts; a missing key fails `.nullable()`; parsed customer and order records come
  back in the schema's field order (`promisedDeliveryDate` before `status`).
- node:http (Node 24.21.0): `res.writeHead()` then `res.end(body)` sent
  `Transfer-Encoding: chunked`; `res.statusCode` + `res.setHeader()` +
  `res.end(body)` sent `Content-Length`. A second `listen` on a taken port
  throws EADDRINUSE (errno -48 on macOS, -98 on Linux). curl against a closed
  port exits with code 7 and prints no status. In zsh, a URL with `?` must be
  quoted (plain zsh: "no matches found").
