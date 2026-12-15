# ERP stage rules (Module 4.4)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

POLICY.md R-14 to R-16 (v1.7) in src/3-erp/erp-stage.ts, tested in
src/3-erp/erp-stage.test.ts (24 tests, invented customer and order records: K-20001 with
einkauf@/m.weber@alpha.example, K-20002 with bestellung@beta.example,
A-10001 to A-10003). No API call, no server.

- Pure functions:
  - `normaliseEmailAddress`: R-14, the address in lower case (the ERP
    stores lower case and compares exactly). Expects the bare address;
    taking it out of a "Name <address>" header belongs to ingestion
    (Module 7).
  - `normaliseOrderNumber`: R-15 (v1.6). `/^([Aa]-?)?\d{5}$/` becomes "A-"
    plus the five digits, anything else `null` (= invalid, never sent to
    the ERP). "A 10001", "A--10001", "K-20001" are invalid. Limit: five
    bare digits are looked up whether R-09 Stufe 2 or Stufe 3; E-07's
    "78432" (extracted in 10/10 baseline runs) becomes a lookup of A-78432,
    E-21's "K-62418" (10/10) is invalid. Since 5.2 the extraction stage
    moves it to customerNumbers before the ERP stage (see Pipeline).
  - `revealOrderOnlyToOwner(senderCustomerNumber, orderSearchResult)`:
    R-16. Another customer's order and a missing one give the same `refused`.
- Types: `ErpAnswer<T>` = found (erpRecord) / not_found / unreachable, a value,
  not an exception. `OrderOutcome` = order / refused / invalid /
  unreachable; only `order` carries data, the whole contract `Order`.
  `ErpStageResult` = unknown_sender / unreachable (R-14, v1.7: ERP down at
  the sender lookup; nothing looked up) / assigned (customerNumber plus one
  `{ extractedOrderNumber, outcome }` per extracted number, in the order
  the extraction listed them, the number as extracted).
- `runErpStage(input, erp)`: sender first; for unknown_sender and
  unreachable nothing else is asked. Order lookups run concurrently
  (`Promise.all`), the results keep the order the extraction listed them;
  one unreachable lookup doesn't affect the others; the same number
  extracted twice is looked up twice (nothing merged). The input has no
  customer numbers, so they can't assign the sender (R-14).
- The ERP is passed in (`Erp` interface, two functions). `ERP_BASE_URL`
  (4.5) picks which server the HTTP client talks to; the parameter picks
  HTTP client or in-memory fake. Rejected: a module-level client imported
  by the stage (the earlier work project's style), because unit tests
  would then need `vi.mock` or the mock server, and test-only behaviour
  lands in the mock or in
  production code (an "is this the mock?" check on the URL, which drifts
  when deployments change). The AI SDK works the same way:
  `generateText({ model })`, with test doubles in `ai/test`.
- The fake ERP lives in src/3-erp/erp-stage.test.ts: exact matching like the mock,
  no business rule, notes every lookup in `calls`, and fails for every
  address or order number in its `unreachable` list.
- Outcome texts: the code holds kinds (`refused`, …); the German texts
  are one table, `outcomeTexts` in src/scripts/utils/outcome-texts.ts (4.7), for entry
  points and later the approval queue. Its keys (`OutcomeWithText`) are
  every kind except `assigned` and `order`; `unreachable` is one key for
  the sender lookup (R-14) and an order lookup (R-16), which share the
  text. tsc refuses the table when a kind has no text.
  src/scripts/utils/outcome-texts.test.ts (4 tests) checks that each text occurs in
  docs/POLICY.md inside „…“, every run of spaces and line breaks read as
  one space (the unknown-sender text is wrapped across two lines). A
  boolean with a message, not `toContain`, which prints all of POLICY.md
  (about 40 KB) on failure. Mutations, once in a scratch copy: a full stop
  removed failed 1 test; without the whitespace rule the unknown-sender
  text failed; a deleted entry failed tsc (TS2741).
- Felix's decisions (POLICY.md, by committing the recommendation): v1.6
  R-15, lower-case prefix or missing hyphen is looked up, a space stays
  invalid; v1.7 R-14, ERP unreachable at the sender lookup returns
  „Auftragsbestand nicht erreichbar.“ (not „keinem Kunden zugeordnet“).
- Renamed by Felix on 26.10.2026 (no behaviour change): decideOrderOutcome
  → revealOrderOnlyToOwner, ErpAnswer's `record` → `erpRecord`,
  OrderLookup's `recorded` → `extractedOrderNumber`, erpDataSchema and
  ErpData → mockErpDataSchema and MockErpData. Commits and handovers
  before that date use the old names. Renamed on 17.11.2026: the Erp
  interface's getOrderStatus → findOrderByNumber (it returns the whole
  order, not only its status; the 4.1 tools in 04_module/, now deleted,
  kept the old name, since they returned a status only), and in src/3-erp/erp-stage.ts
  `sender` → `senderSearchResult` and `answer` → `orderSearchResult`
  (an ErpAnswer may hold no customer or order record), runErpStage's input `orderNumbers` →
  `extractedOrderNumbers` (the email's form, before R-15 adds "A-"), and
  revealOrderOnlyToOwner's `askingCustomerNumber` → `senderCustomerNumber`.
