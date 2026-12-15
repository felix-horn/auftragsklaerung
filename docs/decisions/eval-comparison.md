# Eval comparison (Module 3.4)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

How a model output is compared with a golden label from 3.6 on. Each function is
tested in the .test.ts file next to it.

- Lists (`intents`, `orderNumbers`, `customerNumbers`, `escalationSignals`):
  `hasSameItems` in evals/eval/assertions/helpers/compare.ts. Order is ignored; duplicates count
  (both sides are sorted, not turned into a Set), so a doubled value in the output
  fails. Identifiers are compared exactly, without tolerance.
- `intents`: reduced to their code values with `intentTypes` first. Confidence is
  dropped, not used as a filter; the 0.5 cut stays in schema prose (see Open
  experiments). Since 5.1 one check per intent type: that type is reported as
  often as in the label, once or not at all (eval-assertions.md).
- `deadlineStated`: presence (null vs. text) is a separate check, because a missed
  or invented deadline moves urgency (R-13) and a wording difference does not.
  Since 5.1 presence is also a check of its own, `deadlinePresent`
  (eval-assertions.md).
  Wording: `isDeadlineQuoteMatch` in evals/eval/assertions/helpers/deadline.ts. The normalised label
  must be contained in the normalised output (lower case, whitespace collapsed,
  punctuation at the very end removed, on both sides). Containment, not equality:
  the schema says "quoted verbatim" but not how much to quote, and LABELLING.md's
  quoting convention is for annotators only. Known limit, pinned by a test: extra
  words around the label are accepted. If the 3.6 raw outputs show over-long
  quotes, telling the model how much to quote is a prompt experiment. No calendar
  resolution: the emails carry no sent date, and R-12 anchors deadlines to the time
  of writing.
- `requestedAction`: present vs. null only (see Deferred design questions,
  assertion coverage).
- `urgency` (an eval check until 5.1; the tests stay): `deriveMessageUrgency` takes
  `Pick<EmailExtraction, "escalationSignals" | "deadlineStated">`, so it accepts a
  golden label as well as a model output. Tested against every labelled case plus
  one hand-written R-13 case (repeated contact with a deadline stays medium) that
  no golden case covers. The golden-case tests passed on the first run by
  construction (R-13 was written from the function); their value is catching later
  drift between code and rule.
- R-09 prefix assignment: `assignIdentifiersByPrefix` in
  src/1-extraction/prefix-assignment.ts. Pipeline code: since 5.2 the extraction stage runs
  it on the extractor's answer (see Pipeline), so the eval compares sorted numbers. Stufe 1 only: a number in the exact R-09 format goes to the
  list its prefix names; every other number stays in the list the model chose,
  because Stufe 2 and 3 depend on words only the model sees. Nothing is added, removed or merged. "Exact format" means capital `A-` or
  `K-` followed by five digits. This reading was chosen in 3.4; POLICY.md does not
  say whether e.g. "A-5521" carries the prefix. No golden case depends on it; if
  one appears, settle it in POLICY.md.
