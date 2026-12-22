---
paths:
  - "evals/golden/**"
  - "evals/scripts/golden-*.ts"
  - "docs/POLICY.md"
  - "docs/LABELLING.md"
  - "tests/component/policy-acceptance-cases.ts"
---

# The golden set

Moved from CLAUDE.md on 04.12.2026. How the set was labelled, the second
annotator, and what the model got wrong: docs/decisions/golden-set.md.

## Golden set coverage

- How the set is built (Felix's idea in Module 2): one email exercises
  several rules, and one rule is exercised by several emails, each in a
  different situation.
- Each case lists the situations it was built for (`exercises` in
  evals/golden/cases.ts), taken from evals/golden/policy-situations.ts: every
  situation of POLICY.md's Begriffe and R-01 to R-13 that a golden email can
  carry, in POLICY.md's order. A situation says what the email contains,
  never its label, so `exercises` does not give the labeller the answer. The
  second annotator gets the texts only, never `exercises`.
- A misspelt situation fails tsc (the case type allows only the listed
  texts) and the golden set's validation. evals/golden/policy-situations.test.ts
  checks that each situation names a rule that is a heading in POLICY.md and
  that the list follows POLICY.md's order.
- `npm run golden:coverage` (no API): the situations without an email, each
  situation with its emails, each email with its situations, and the intents
  and urgency the labels give. Every situation has an email since
  22.12.2026; one that loses its last email is a gap to close.
- A situation no email has goes into an existing email first. An email can
  carry it when the change leaves no situation without an email (E-08 gave
  up "a number with prefix, named to match", which 11 other emails keep) and
  the email is not E-06 (the done-when email). Only when no email can is a
  new one written,
  and the commit says why. A changed text keeps its ID and gets an entry in
  `textChanges` (date and change); it rechecks every label of its case and
  sets policyVersion to the current version (cases.ts header; LABELLING.md,
  `policyVersion`).
- Examples in POLICY.md and LABELLING.md are invented, never taken from a
  golden email, and no email is written from one of them: the second
  annotator gets both documents and must not find an answer there.
- A rule change in POLICY.md updates policy-situations.ts and the cases'
  `exercises` in the same commit; a change to R-13 to R-17 also rechecks
  the policy cases' rule lines and expected results (ERP stage, Test data).
- Outside the coverage: the wording of requestedAction is compared present
  vs null only, so an invented detail inside a stated action passes. R-14 to
  R-17 decide the ERP stage, which no golden-set check reaches; they are
  tested in src/3-erp/erp-stage.test.ts, src/4-urgency-after-lookup/urgency-after-lookup.test.ts,
  tests/component/process-email.test.ts and
  tests/component/process-email-against-policy-cases.test.ts (ERP stage).
