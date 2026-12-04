# tests/

The tests that run several parts of the application together. Each folder is named after a test level: how much of the system runs for real.

| Folder | Level | What runs for real | Files |
|---|---|---|---|
| `integration/` | integration test | our ERP client against a real HTTP server: the mock ERP, and a server that misbehaves on purpose | `erp-client.test.ts` |
| `component/` | component test | the pipeline (`processEmail`), with the model and the ERP replaced | `process-email.test.ts`: a fake extractor and a fake ERP, checks which stage's result goes where. `process-email-against-policy-cases.test.ts`, the policy test: runs the cases of `policy-acceptance-cases.ts` (expected results the policy owner decided from `POLICY.md`), with golden labels instead of the model and the mock ERP with its seed; checks the code against `POLICY.md` as the policy owner reads it |
| `e2e/` | end-to-end test | everything, entered where a user enters | from Module 8 |

**Not in here**

- Unit tests (one function or file) sit next to their file, e.g. `src/3-erp/erp-stage.test.ts`.
- The tests in `evals/` and `mock-erp/` test the eval's own code and the mock ERP; they sit next to their files too.
- Evals call the model and live in `evals/`.

**Running them**

`npm test` runs every `*.test.ts` file in the repo, these included. No test calls the API, and none needs `.env` or a mock ERP running in another terminal: the tests that need the mock start their own on a free port.

More: `docs/EXPLANATIONS.md`, entry 8.
