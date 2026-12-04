---
paths:
  - "src/process-email.ts"
  - "src/2-message-urgency/**"
  - "src/4-urgency-after-lookup/**"
  - "src/scripts/**"
  - "tests/component/**"
---

# The pipeline, the two urgency stages and the scripts

Read before changing:

- processEmail: what is passed in, what is imported, the stage order, a
  failed extraction: docs/decisions/pipeline.md
- the urgency after the lookup (R-17) and the lookup day:
  docs/decisions/urgency-after-the-lookup.md
- the urgency of the message (R-13) and its tests on the golden labels:
  docs/decisions/eval-comparison.md; why stage 2 imports nothing from
  stages 3 and 4: docs/decisions/src-layout.md
- the policy cases and the policy test: docs/decisions/erp-stage.md, from
  "Test data" on
- what goes where in src/: src/README.md; why: docs/decisions/src-layout.md
