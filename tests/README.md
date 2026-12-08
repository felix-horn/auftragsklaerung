# tests/

The tests that run several parts of the application together. Each folder is named after a test level: how much of the system runs for real.

**Every kind of test and eval, and where it lives**

| Kind | What runs for real | Where |
|---|---|---|
| unit test | one function or file | next to its file, e.g. `src/3-erp/erp-stage.test.ts` |
| integration test | our ERP client against a real HTTP server: the mock ERP, and a server that misbehaves on purpose | `integration/erp-client.test.ts` |
| component test | the pipeline (`processEmail`), with the model and the ERP replaced | `component/`, below |
| end-to-end test | everything, entered where a user enters | `e2e/`, from Module 8 |
| contract test | the mock ERP's answers against `contracts/erp-api.json` | `mock-erp/server.test.ts` |
| eval | the extractor with the real model | `evals/` |

Does it call the model? Then it's an eval: the answers vary, so runs are repeated, and each run costs money. Everything else is a test (vitest). Why we need both: `docs/EXPLANATIONS.md`, entry 2.

**The two component tests**

- `process-email.test.ts`: a fake extractor and a fake ERP; checks which stage's result goes where.
- `process-email-against-policy-cases.test.ts`, the policy test: runs the cases of `policy-acceptance-cases.ts` (expected results the policy owner decided from `POLICY.md`), with golden labels instead of the model and the mock ERP with its seed; checks the code against `POLICY.md` as the policy owner reads it.

The other vitest files in `evals/` and `mock-erp/` test the eval's own code and the mock ERP, so they sit next to their files too.

**Running them**

`npm test` runs every `*.test.ts` file in the repo, these included. No test calls the API, and none needs `.env` or a mock ERP running in another terminal: the tests that need the mock start their own on a free port.
