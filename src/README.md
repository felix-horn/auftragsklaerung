# src/

Our application: the pipeline, which processes one email, and the scripts that start it. One folder per stage, numbered in the order the pipeline runs them, and one for the scripts.

```
src/
  1-extraction/         stage 1, the extraction stage
    extraction-stage.ts   the stage (runExtractionStage): the extractor's
                          answer, finished by rules in code (R-09, R-07)
    extract.ts            the extractor (extractEmail): one model request
    schema.ts             the Zod schema of an extraction
    prefix-assignment.ts  R-09's prefix rule (Stufe 1)
  2-message-urgency/    stage 2
    message-urgency.ts    urgency of the message (R-13)
  3-erp/                stage 3, the ERP stage
    erp-stage.ts          the rules: who is asking, what is looked up, what
                          the sender may see (R-14 to R-16); the Erp
                          interface, so the ERP can be the client or a fake
    erp-client.ts         Erp over HTTP: checks every answer against the
                          contract; found, not found or unreachable
    erp-contract.ts       the ERP's schemas under our names
    generated/            generated from contracts/erp-api.json; never edited
  4-urgency-after-lookup/
                        stage 4
    urgency-after-lookup.ts
                          urgency after the lookup (R-17)
  process-email.ts      the pipeline (processEmail): its four stages for one email
  scripts/              what npm run starts: process:golden-email,
                        write:request-body-reference
    utils/                imported by the scripts only: config (.env),
                          today's date in Germany, the clerk's outcome texts
```

**Rules**

- Pipeline code (everything outside `scripts/`) never imports from `scripts/`. It gets the extractor, the ERP and the lookup day passed in; an entry point (a script, or the promptfoo provider) supplies the real ones, a test a fake or, for the ERP, the client against the mock ERP.
- The numbers are the order in `processEmail`. A stage added between two others renumbers the folders after it, in the same commit; one added at the end takes the next number.
- Unit tests sit next to their files (`erp-stage.test.ts` next to `erp-stage.ts`). Tests that run several parts together are in `tests/`.

**One ERP lookup, file by file**

The pipeline gets the ERP passed in: the client in `process-golden-email.ts` and in the policy test, a fake in `erp-stage.test.ts` and `process-email.test.ts`. With the client, one order lookup runs through these files:

```
src/process-email.ts
  │ runErpStage(…, erp)
  ▼
src/3-erp/erp-stage.ts
  │ erp.findOrderByNumber(…)
  ▼
src/3-erp/erp-client.ts
  │ GET {ERP_BASE_URL}/orders/…
  ▼
mock-erp/server.ts
(or a real ERP)
```

The mock ERP, and the contract both sides generate their schemas from: [`mock-erp/README.md`](../mock-erp/README.md). The words used here (pipeline, stage, extractor, extraction, entry point, script): [`docs/GLOSSARY.md`](../docs/GLOSSARY.md). Why the folders are cut this way: `docs/decisions/src-layout.md`.
