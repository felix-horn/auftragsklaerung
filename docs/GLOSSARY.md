# Glossary: words used in this project

Each word below has one meaning in this project, and `CLAUDE.md`, `README.md`, code comments and commit messages use it in that meaning (since 4.9). Where a word has two meanings elsewhere, the row says which one is meant here, and the text always qualifies the word. Wordings that were replaced are listed under **Changed terms**, below the table.

A new or renamed term goes into the table in the same commit (`CLAUDE.md`, Conventions). Moved out of `docs/EXPLANATIONS.md` on 04.12.2026, wording unchanged except where it pointed to that file's entries.

| Word | Meaning here |
|---|---|
| golden set | The 22 German emails in `evals/golden/cases.ts`, each with its correct labels. |
| label | The correct value of one field for one golden email, decided from `POLICY.md` alone. |
| rule | One numbered business rule in `POLICY.md`, such as R-12 (Fristen). Its ID is never renumbered or reused. A file in `.claude/rules/` is a Claude Code rule, always called that. |
| Claude Code rule | A file in `.claude/rules/`: instructions for one part of the repo, which Claude Code loads when it reads or edits a file that the rule's `paths:` names (since 04.12.2026). `CLAUDE.md`, "Where things are", lists them. Not a business rule. |
| convention | One instruction in `LABELLING.md` on how to write a label down. It never decides what the label is. |
| annotator | Whoever labels the golden set: Felix, and in Module 3.3 a second annotator, Gemini, in a fresh session with only `POLICY.md`, `LABELLING.md` and the emails. |
| pipeline (processing pipeline) | `processEmail` in `src/process-email.ts`: email text, sender address and lookup day in, its four stages run one after the other. Never CI, never what the eval runs. |
| stage | One of the pipeline's four parts, in this order: 1. the extraction stage; 2. urgency of the message (R-13); 3. the ERP stage (R-14 to R-16); 4. urgency after the lookup (R-17). |
| pipeline code | The code the stages run: `src/process-email.ts`, `src/2-message-urgency/message-urgency.ts`, `src/4-urgency-after-lookup/urgency-after-lookup.ts`, `src/1-extraction/` and `src/3-erp/`. Entry points and tests call it but aren't pipeline code. |
| entry point | A file that is started, calls pipeline code and decides what to show: the scripts in `src/scripts/` and the promptfoo provider, `evals/providers/extract-email.ts`. From Module 7 also the application's own (the ingestion of incoming emails, the Next.js app). |
| script | A file in `src/scripts/` that a developer starts through one npm script: `npm run process:golden-email`, `write:request-body-reference`. Each is an entry point. The files only the scripts use are in `src/scripts/utils/` (`config.ts`, `calendar-date.ts`, `outcome-texts.ts`). "npm script" means the entry in `package.json`. |
| request body reference | `docs/request-body-reference.json`: the body of one extraction request exactly as sent to Anthropic, written by `npm run write:request-body-reference` and compared with `git diff` after a change to the system prompt, the schema or a `generateText` parameter. |
| extractor | `extractEmail` in `src/1-extraction/extract.ts`: one model request that turns an email into an extraction. The eval runs the extractor, not the pipeline. |
| extraction | The extractor's answer: one object that fits the Zod schema. The pipeline's part that produces it is the extraction stage. |
| field | One part of the extraction: `intents`, `requestedAction`, `orderNumbers`, `customerNumbers`, `escalationSignals`, `deadlineStated`. The eval checks each with one or more field checks. Urgency is not a field: stage 2 (`deriveMessageUrgency`) derives it from two fields, and the eval checked it until 09.12.2026. |
| Zod schema | `emailExtractionSchema` in `src/1-extraction/schema.ts`: the full definition of an extraction, including rules that JSON Schema can't express. |
| JSON Schema | A standard format for describing JSON. The AI SDK converts the Zod schema into it, and that copy is what Anthropic receives. |
| token | The unit a model writes in: a word or a piece of one. |
| eval | A measurement that calls the model: promptfoo sends the 22 golden emails through the extractor and grades every field of each answer. The answers vary, so runs are repeated, and each run costs money. "Eval of the whole pipeline" names an eval that would grade the pipeline's result instead; we have none (`docs/decisions/erp-stage.md`). |
| eval run | One pass of all 22 golden emails through the extractor: 22 API calls, about 12.5 US cents. |
| check | One assertion on one email, such as E-16 `intents.cancellation`. 22 emails × 15 assertions = 330 checks per eval run (8 and 176 until 09.12.2026). `evals/promptfooconfig.yaml` lists them; `evals/README.md` says what each one asks. |
| guarded check | A check that was right in all ten baseline runs. If it is wrong in a CI run, the gate turns red. The baseline decides per email which checks are guarded: 317 of 330 today. |
| coarse check, finer check | A coarser check compares less detail than the answer holds, so more answers count as the same. For a deadline, from fine to coarse: its wording (`deadlineStated`), whether there is one (`deadlinePresent`), the urgency it leads to (checked until 09.12.2026). A coarser check wobbles less and is guarded more often, but misses every error it can't tell apart. |
| narrower check | A check of a smaller part of the answer, at the same detail. `intents.cancellation` asks only whether `cancellation` is reported exactly when the label has it, not whether the whole list is right. The eight intent checks together tell apart what one check of the whole list did, but each is guarded on its own: on E-16, `intents.cancellation` stays guarded while `intents.complaint` is wrong in every run. |
| field check | A check of one field: every check except `schemaValid`, which has no label (a broken answer already fails every field check). 14 per email, 308 per eval run. |
| field comparison | One field of one email compared with its label as a whole, 7 per email (the six fields and the urgency label): the unit of the second annotator's agreement (148 of 154) and of the eval's totals until 09.12.2026 (154 per run). The eval now counts field checks. |
| baseline | Ten eval runs of the unchanged extractor, stored in `evals/baseline/`. Every comparison is made against it. |
| gate | The step at the end of a CI run that compares its one eval run with the baseline and decides green or red. |
| CI | GitHub Actions running `.github/workflows/ci.yml` on every push, every night and on demand. Not a pipeline, and not CI/CD: nothing is deployed. |
| CI run | One run of the CI workflow: type check, tests (vitest), one eval run, then the gate. On a push, the eval run and the gate only when the push changed an eval input; scheduled and manual runs always run them. |
| eval input | A file whose change can move an eval run or the gate's verdict: every file under `evals/`, every file the eval's entry points import (as the TypeScript compiler resolves them: today `src/1-extraction/extract.ts` and `schema.ts`; until 5.1 also `src/2-message-urgency/message-urgency.ts`), and `package.json`, `package-lock.json`, `tsconfig.json`, the CI workflow. A push that changes none runs no eval (`evals/eval-inputs.ts`). |
| workflow | Always qualified: the CI workflow (`.github/workflows/ci.yml`); a workflow in Anthropic's sense (predefined code paths, as opposed to an agent that picks its own steps; the pipeline is one, `docs/decisions/erp-stage.md`); an n8n workflow (Module 14). |
| test (vitest) | One `test(...)` block in a `*.test.ts` file. Same result every run, free, pass or fail; never calls the API. Its level says how much of the system it runs (`tests/README.md`). |
| unit test | A test of one function or file, with no server: `src/3-erp/erp-stage.test.ts`. Sits next to its file. |
| integration test | Our code against a real HTTP server: the ERP client against the mock ERP, `tests/integration/erp-client.test.ts`. |
| component test | The whole pipeline with its dependencies replaced: the model by labels or a fake, the ERP by the mock or a fake. In `tests/component/`. The test level (Clemson, Richardson), not a test of a React component. |
| contract test | One side's answers checked against the agreed contract: `mock-erp/server.test.ts`, the mock ERP's answers against `contracts/erp-api.json`. |
| end-to-end test | A test that enters where a user enters and runs most of the system: from Module 8, in `tests/e2e/`. Only this test level is called end-to-end. |
| snapshot test | A test whose expected values were taken from the code's own output (vitest's `toMatchSnapshot`). It notices that a result changed, never that it is wrong. None in this project: the policy cases are decided from `POLICY.md`, never by running the code. |
| policy owner | The owner of `POLICY.md` and of everything decided from it: the golden labels and the policy cases' expected results. Felix; documented in `.github/CODEOWNERS`. Code and docs name the role, not the person (`CLAUDE.md`, Goal). |
| code's author | Whoever writes the pipeline code and its other tests, a person or an AI assistant; here mostly Claude. |
| policy case | A golden email with a copy of its golden labels, an invented sender address, a lookup day, the rules that decide its result, and the expected result: what the pipeline must return for it under R-13 to R-17, decided by the policy owner from `POLICY.md`. The acceptance cases of the stages after the extraction: the owner of a requirement decides what is accepted. In `tests/component/policy-acceptance-cases.ts`, which also says why the policy owner decides them. |
| expected result | The part of the pipeline's result a policy case states: the urgency of the message, the sender's customer, each order number as looked up with the kind of its outcome, and the urgency after the lookup. |
| outcome | What one order lookup gives the clerk (R-16): the order, refused, invalid or unreachable (`OrderOutcome`). Its text is in `src/scripts/utils/outcome-texts.ts`. |
| policy test | `tests/component/process-email-against-policy-cases.test.ts`: the policy cases, with their golden labels in place of the model's answer and the mock ERP over HTTP. A component test. It checks the code's reading of `POLICY.md` against the policy owner's; `tests/component/process-email.test.ts` checks, with invented customer and order records and a fake ERP, which stage's result goes where. |
| mock ERP | The stand-in for the ERP team's server, in `mock-erp/`: a real HTTP server, started with `npm run erp`. |
| fake ERP | A plain object in a test file that implements the `Erp` interface directly, with no HTTP: `src/3-erp/erp-stage.test.ts`, `tests/component/process-email.test.ts`. |
| record | An entry in the ERP's data and nothing else: a customer record or an order record, always called that (`erpRecord` in code holds one or the other). Documentation is "documentation"; what the extractor puts into a field is "extracted"; the outcome text of an ERP lookup is "returned"; a check right in every baseline run is "right in all ten baseline runs" or "guarded". |
| provider (promptfoo) | The adapter promptfoo calls to get an answer: `evals/providers/extract-email.ts`. |
| provider (LLM) | The company whose model we call: Anthropic, or Google for Gemini. |
| prompt (promptfoo) | The template in `promptfooconfig.yaml`, `"{{email}}"`: the email text and nothing else. |
| prompt (model) | The instructions the model gets inside `extractEmail`: the system prompt and the schema descriptions. "Change a prompt" means this one. |
| test case (promptfoo) | One golden email with its labels, as promptfoo runs it. |

**Changed terms**

| Decided | Old wording | New wording | Why |
|---|---|---|---|
| 30.11.2026 | "pipeline" for what the eval runs ("the unchanged pipeline") | "extractor" ("the unchanged extractor") | Since 4.7 the pipeline is `processEmail`, which also runs the ERP stage. The eval never runs it. |
| 30.11.2026 | "extraction" for the pipeline's first part | "the extraction stage" | "Extraction" is the extractor's answer. |
| 30.11.2026 | "step" for a part of the pipeline | "stage" | One word for one thing. "Step" stays for course steps such as 4.9. |
| 30.11.2026 | "Stage 1–5" in `EXPLANATIONS.md`, entry 5 | "Station 1–5" | Those are stations of one model request, not pipeline stages. |
| 30.11.2026 | "workflow" alone | "CI workflow", "workflow in Anthropic's sense", "n8n workflow" | Three different things. |
| 30.11.2026 | "end-to-end test" for the test of the pipeline cases | "pipeline test" (a component test) | An end-to-end test enters where a user enters (Fowler, Clemson, Richardson); this one starts at `processEmail` with the model replaced. |
| 30.11.2026 | "the planned end-to-end eval" | "an eval of the whole pipeline" | "End-to-end" names only the test level. Eval writing also uses it for grading a whole pipeline (Anthropic's RAG cookbook prints "Evaluating End-to-End"). |
| 30.11.2026 | test "layers" | test "levels" | The usual name for unit, integration, component and end-to-end tests. |
| 02.12.2026 | "unit tests" for every vitest test (CI step, `README.md`, `EXPLANATIONS.md`) | "tests (vitest)" | Since 4.9, `tests/` holds integration and component tests too. |
| 02.12.2026 | "pipeline test", "pipeline case" (`tests/component/pipeline-cases.test.ts` and `pipeline-cases.ts`) | "policy test", "policy case" (`tests/component/policy-cases.test.ts`, one file) | The other component test runs the same pipeline; what sets this one apart is that it checks the code against `POLICY.md` as Felix reads it. |
| 02.12.2026 | "expected outcome" for what a policy case states (`ExpectedOutcome`) | "expected result" (`ExpectedResult`) | "Outcome" means what one order lookup gives the clerk (R-16); an expected result holds one outcome per order. |
| 04.12.2026 | `tests/component/policy-cases.test.ts` for the policy cases and the policy test together | `tests/component/policy-acceptance-cases.ts` (the cases) and `tests/component/process-email-against-policy-cases.test.ts` (the policy test) | A file named `x.test.ts` reads as the test of `x.ts`, so the old name read as a test of the cases themselves. The new names say what the cases are and what the test runs. Not `policy-cases-decided-by-felix.ts` (briefly used the same day): code names roles, not people. |
| 04.12.2026 | "Felix" and "Claude" for who decides or writes something, in code comments | "the policy owner", "the code's author" | A company names roles; people change jobs. `docs/decisions/` and commit messages still say who decided what. |
| 04.12.2026 | "the model request" for what `processEmail` gets passed in (`ExtractEmail`); "fake model request" in tests | "the extractor"; "fake extractor" (`fakeExtractor`) | What is passed in is `extractEmail` or a fake of it, and the extractor is `extractEmail`. "Model request" still names the one request the extractor sends. |
| 04.12.2026 | "record" in four other meanings: documentation ("recorded in `CLAUDE.md`", step 4.9 "Records"); what the extractor puts into a field ("the extraction recorded", "recorded order number"); `POLICY.md`'s „festgehalten“ for an ERP outcome text; a check's history ("perfect baseline record") | "documentation", "documented"; "extracted"; "returns"; "right in all ten baseline runs" or "guarded" | "Record" keeps one meaning: a customer record or an order record in the ERP's data. Older text, such as commits and the roadmap's revision history, keeps the old wording. |
| 04.12.2026 | `src/entry-points/` for the folder of what `npm run` starts | `src/scripts/` | "Entry point" is the wider term: the promptfoo provider is one too, and Modules 7 and 8 bring the application's own. The folder holds developer scripts only. "Entry point" keeps its meaning. |
| 04.12.2026 | "dump the request body", "the dumped body"; `npm run dump:reference`, `npm run dump`, `dump-body.ts` | "write the request body reference", "the request body reference"; `npm run write:request-body-reference`, `write-request-body-reference.ts` | The name says what the file is for, not how it is made. Not "snapshot": that word already means a fixed model version. `npm run dump` (any other path) was dropped; `git checkout` undoes a look at the reference. |
| 09.12.2026 | "field comparisons" for the eval's totals per run (154) | "field checks" (308) | With one check per intent type, one field can have several checks. "Field comparison" keeps its older meaning (one field compared as a whole) for the numbers measured that way. |
