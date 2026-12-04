# Urgency after the lookup (Module 4.6)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

POLICY.md R-17 (v1.9) in src/4-urgency-after-lookup/urgency-after-lookup.ts, tested in
src/4-urgency-after-lookup/urgency-after-lookup.test.ts (20 tests, invented customer and order
records: K-20001's orders A-10001 to A-10003). No API call, no server.

- `deriveUrgencyAfterLookup({ messageUrgency, intents, erpStageResult,
  lookupDate })` returns one urgency. `messageUrgency` is R-13's result
  (`deriveMessageUrgency`); R-17 keeps it valid next to the raised one, so the
  caller holds both (4.7). The whole `ErpStageResult` goes in, so the
  "no raise" cases (unknown sender, ERP unreachable, refused, invalid and
  unreachable lookups) are decided and tested in the function, not by the
  caller.
- Raised to medium (never to high; medium and high stay) when one order
  with data (outcome `order`) has an overdue promise, or has the status
  `in_progress` while `intents` contains `cancellation`. One qualifying
  order among several is enough.
- `isPromiseOverdue(order, lookupDate)`: a promised date exists, the
  status is not `delivered` (`shipped` is not delivered), and the date is
  before the lookup day. On the promised day itself: not overdue
  (Felix's decision, POLICY.md v1.9).
- Shipped or not is the status alone; `shippedOn` decides nothing
  (Felix's decision, v1.9). The ERP's document does not tie the two
  (ERP contract (Module 4.5)); the clerk sees both in the R-16 result.
  Rejected: the shipping date deciding; raising when either field says
  "not shipped"; treating a mismatch as „nicht erreichbar“ (the document
  allows it, and a repeated lookup returns the same mismatch).
- Dates are `YYYY-MM-DD` texts, the ERP's form. Year first and fixed width
  make `<` on the texts compare the dates (tested across a month and a
  year end). No date library: Node 24.21.0 has no `Temporal`.
- The lookup day is passed in, never read inside, so tests and the 4.8
  eval fix it. With the seed and the real date, E-06 from a Kessler
  address changes from low to medium on 2026-11-07.
- The lookup day is the calendar day in Germany:
  `toCalendarDateInGermany(instant)` in src/scripts/utils/calendar-date.ts, tested in
  src/scripts/utils/calendar-date.test.ts (6 tests, fixed instants; they pass with the
  machine's TZ set to Europe/Berlin, America/New_York or Asia/Tokyo).
  src/scripts/process-golden-email.ts (4.7) passes
  `toCalendarDateInGermany(new Date())`; pipeline code never reads the
  clock. Not `toISOString().slice(0, 10)`: that is
  the UTC day, which at 00:30 in Germany still names the day before (from
  00:00 to 00:59 in winter, to 01:59 in summer).
- How: `Intl.DateTimeFormat` with `timeZone: "Europe/Berlin"` (Intl knows
  when the clocks change) and `formatToParts`, which names year, month and
  day. Not `format()` with a locale whose order happens to be
  year-month-day: that order is locale data, not a promise of the API.
  Mutation, once in a scratch copy: `timeZone: "UTC"` failed 4 of the 6
  tests.
- Two mutations, each made once in a scratch copy: `<=` instead of `<`
  failed 3 tests; `shippedOn === null` instead of the status failed 1.
