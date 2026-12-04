# src/

Our application: the pipeline, which processes one email, and the entry points that start it. One folder per stage that has files of its own, and one for the entry points.

```
src/
  process-email.ts      the pipeline (processEmail): its four stages for one email
  message-urgency.ts    stage 2: urgency of the message (R-13)
  urgency-after-lookup.ts
                        stage 4: urgency after the lookup (R-17)
  extraction/           stage 1, the extraction stage
    extract.ts            the extractor (extractEmail): one model request
    schema.ts             the Zod schema of an extraction
    prefix-assignment.ts  R-09's prefix rule (not used by the pipeline yet)
  erp/                  stage 3, the ERP stage
    erp-stage.ts          the rules: who is asking, what is looked up, what
                          the sender may see (R-14 to R-16)
    erp-client.ts         the ERP over HTTP
    erp-contract.ts       the ERP's schemas under our names
    generated/            generated from contracts/erp-api.json; never edited
  entry-points/         what is started: npm run extract:golden-set,
                        process:golden-email, dump
    utils/                imported by the entry points only: config (.env),
                          today's date in Germany, the clerk's outcome texts
```

**Two rules**

- Pipeline code (everything outside `entry-points/`) never imports from `entry-points/`. It gets the extractor, the ERP and the lookup day passed in; an entry point supplies the real ones, a test a fake.
- Unit tests sit next to their files (`erp-stage.test.ts` next to `erp-stage.ts`). Tests that run several parts together are in `tests/`.

More: `docs/EXPLANATIONS.md`, entry 9 (the ERP files one by one); the terms (pipeline, stage, extractor, extraction, entry point) are defined at its end.
