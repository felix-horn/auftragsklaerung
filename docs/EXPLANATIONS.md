# Explanations

Quick lookups for this repo: what a file is for, and why something is built the way it is. Each entry should take under a minute to read. The full reasoning is in `docs/decisions/` and in the code comments; where this file disagrees with them, they are right.

[Words used in this project](#words-used-in-this-project), at the end, is the project's glossary: every term has one meaning, and `CLAUDE.md`, `README.md`, code comments and commit messages use it in that meaning. A new or renamed term goes into that table in the same commit (`CLAUDE.md`, Conventions).

Entry numbers are IDs and never change, so they aren't in order.

## Contents

- Files
  - [10. What's where in `src/`?](#10-whats-where-in-src)
  - [9. What are the ERP files for?](#9-what-are-the-erp-files-for)
- Evals
  - [1. What is promptfoo, and why do we use it?](#1-what-is-promptfoo-and-why-do-we-use-it)
  - [2. Why not just vitest?](#2-why-not-just-vitest)
  - [3. Why is `evals/` so big?](#3-why-is-evals-so-big)
  - [6. What does the baseline do, and when does it change?](#6-what-does-the-baseline-do-and-when-does-it-change)
- Tests
  - [8. Which kinds of tests and evals do we have, and where do they live?](#8-which-kinds-of-tests-and-evals-do-we-have-and-where-do-they-live)
- Golden set
  - [4. `POLICY.md` or `LABELLING.md`?](#4-policymd-or-labellingmd)
  - [7. Why is a deadline not an escalation signal?](#7-why-is-a-deadline-not-an-escalation-signal)
- Extraction
  - [5. How do we make sure the answer fits the schema?](#5-how-do-we-make-sure-the-answer-fits-the-schema)
- [Words used in this project](#words-used-in-this-project)

---

## Files

### 10. What's where in `src/`?

[`src/README.md`](../src/README.md) has the tree: one folder per stage, numbered in the order the pipeline runs them, and one for the scripts. Entry 9 lists the ERP files one by one.

*As of 04.12.2026.*

### 9. What are the ERP files for?

The ERP is the company's order system. The ERP stage asks it two things: which customer a sender address belongs to, and the data of an order. The ERP team describes both lookups in an OpenAPI document. `mock-erp/` is a stand-in server that answers the way the real ERP would.

**How one lookup runs**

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

**The contract: what the ERP's answers look like**

| File | What it is |
|---|---|
| `contracts/erp-api.json` | The ERP team's OpenAPI document: both lookups and every possible answer. Never edited; a new version replaces it as a whole. |
| `orval.config.ts` | Settings for `npm run erp:generate`, which turns the document into Zod schemas: one copy for us, one for the mock. |
| `src/3-erp/generated/erp-api.ts` | Our generated copy, with orval's names (`GetOrder200Response`). Never edited. |
| `src/3-erp/erp-contract.ts` | The same schemas under our names: `customerSchema`, `orderSchema`, and the types `Customer` and `Order`. |

**Pipeline code (`src/3-erp/`, `src/process-email.ts`) and scripts (`src/scripts/`)**

| File | What it is |
|---|---|
| `src/3-erp/erp-stage.ts` | The ERP stage's rules, with no HTTP: who is asking (R-14), which numbers are looked up (R-15), what the sender's customer may see (R-16). Defines the `Erp` interface. |
| `src/3-erp/erp-client.ts` | Implements `Erp` over HTTP: sends the requests, checks every answer against the contract, and returns found, not found or unreachable. The details of a failure go to developers, never to the clerk. |
| `src/scripts/utils/config.ts` | Reads `ERP_BASE_URL` from `.env` once, at startup, and checks it. Only the scripts use it. |
| `src/scripts/utils/outcome-texts.ts` | The clerk's text for each outcome, word for word from `POLICY.md`, such as „Auftragsbestand nicht erreichbar.“ |
| `src/process-email.ts` | The pipeline, `processEmail`: its four stages for one email, one after the other (the extraction stage, urgency of the message, the ERP stage, urgency after the lookup). |
| `src/scripts/process-golden-email.ts` | Script: one golden email through the pipeline, from a sender address you type, against whatever answers at `ERP_BASE_URL`. One API call. |

**The mock ERP (`mock-erp/`)**: stands in for the ERP team's server. Nothing in `src/` imports it. [`mock-erp/README.md`](../mock-erp/README.md) shows how it is built, step by step from the contract, and what its seed holds.

| File | What it is |
|---|---|
| `mock-erp/main.ts` | Starts the mock: `npm run erp`, port 4100. Refuses to start if `data.json` breaks the rules. |
| `mock-erp/server.ts` | The two endpoints. Hands any customer or order record to any caller; the rules are the ERP stage's job. |
| `mock-erp/data.json` | The invented customers and orders. |
| `mock-erp/data-schema.ts` | The rules for `data.json`: the contract, plus lower-case addresses and no duplicates. |
| `mock-erp/generated/erp-api.ts` | The mock's own generated copy. Never edited. |

**Tests** (`npm test`, no API call; levels in entry 8)

| File | What it tests |
|---|---|
| `src/3-erp/erp-stage.test.ts` | unit: the rules, with a fake ERP |
| `src/scripts/utils/config.test.ts` | unit: the checks on `ERP_BASE_URL` |
| `src/scripts/utils/outcome-texts.test.ts` | unit: each text occurs word for word in `POLICY.md` |
| `tests/integration/erp-client.test.ts` | integration: the client against the mock, and against a server that misbehaves on purpose |
| `tests/component/process-email.test.ts` | component: the pipeline with a fake extractor and a fake ERP |
| `tests/component/process-email-against-policy-cases.test.ts` | component, the policy test: the policy cases of `tests/component/policy-acceptance-cases.ts` (golden email, its golden labels, invented sender, lookup day, the rules that decide the result, expected result) against the mock, with each case's golden labels in place of the model's answer |
| `mock-erp/server.test.ts` | contract: every answer of the mock against `contracts/erp-api.json`, and a case for every answer the document lists |
| `mock-erp/data.test.ts` | `data.json` against its rules, without starting the server |
| `mock-erp/data-schema.test.ts` | the data rules themselves, with invented customer and order records |

**Elsewhere**

| File | What it is |
|---|---|
| `.env.example` | `ERP_BASE_URL=http://127.0.0.1:4100`: the mock's address |
| `.github/workflows/ci.yml` | The step "Generated code matches contracts/" fails if `npm run erp:generate` was forgotten or a generated file was edited. |

Deleted in 4.9: `04_module/try-erp-client.ts` and the practice server. Older chats mention them; read them with `git show module-4:04_module/<file>`. When the ERP team sends a new document: `docs/decisions/erp-contract.md` has the steps.

*As of 02.12.2026, end of Module 4.*

---

## Evals

### 1. What is promptfoo, and why do we use it?

promptfoo is a test runner for model calls. It sends each of the 22 golden emails through our real extractor, `extractEmail`, checks every field of the answer against its label, and stores every result. That gives an accuracy number per field that can be repeated (`--repeat 10`) and compared between versions of the extractor.

| Key in `evals/promptfooconfig.yaml` | File | Job |
|---|---|---|
| `providers` | `evals/providers/extract-email.ts` | calls the real `extractEmail` |
| `tests` | `evals/golden-tests.ts` | the 22 emails, with their labels as metadata |
| `defaultTest.assert` | `evals/assertions/` | 8 checks per email: the shape, and one per field |

The model never gets a label, `POLICY.md` or `LABELLING.md`.

---

### 2. Why not just vitest?

We use both. vitest tests code that gives the same answer every time and calls no API: the comparison rules, `deriveMessageUrgency`, the gate. promptfoo measures the extractor, which costs money (about 12.5 US cents per eval run) and answers differently each time: with nothing changed, 145 to 148 of 154 field comparisons are right.

Rule of thumb: if the question needs the model to answer it, it's an eval.

---

### 3. Why is `evals/` so big?

About 2,100 lines of code and labels, plus one 67,000-line data file: the baseline (entry 6). If the model gave the same answer every time, the golden set, the comparison rules and the assertions would be enough. The report, the gate and the baseline exist because it doesn't.

| Part | Files | Why it's there |
|---|---|---|
| golden set | `golden/cases.ts`, `case-schema.ts`, `situations.ts`, `coverage.ts` | the emails, their right answers, and which situations they cover |
| what counts as right | `golden/compare.ts`, `deadline.ts` | lists ignore order but count duplicates; a deadline must be present before its words are compared |
| assertions | `assertions/` | one check per field; a broken answer counts as wrong in every field instead of dropping out of the count |
| report | `report.ts` | each check over ten runs: always right, always wrong, or wobbling |
| gate | `gate.ts`, `gate-cli.ts`, `baseline/` | the CI verdict (entry 6) |
| tests | `*.test.ts` | for all of the above, because a wrong comparison makes every number wrong |

[`evals/README.md`](../evals/README.md) has the tree.

*As of 02.12.2026.*

---

### 6. What does the baseline do, and when does it change?

`evals/baseline/` holds ten eval runs of the unchanged extractor. It answers two different questions:

| | CI gate | Experiment |
|---|---|---|
| Question | Did a check break that never broke? | Did my change make a check better or worse? |
| Runs | 1, on every push and every night | 10, by hand, against the baseline's 10 |
| Rule | wrong now, but right in all 10 baseline runs → red | the table in `docs/decisions/noise-and-comparing-runs.md` (worked out from Fisher's exact test): 0/10 counts as fixed from 4/10; 10/10 counts as harmed at 6/10 |

165 of the 176 checks are guarded checks: right in all ten baseline runs, so only they can turn CI red. The other 11 are listed, but don't decide.

**When it changes**

- **An experiment is adopted:** its ten-run export replaces the baseline, in the same commit.
- **A label or golden email changes:** the gate gives no verdict until the extractor has been run ten times again (done on 25.11.2026, after E-08's text changed).
- **CI is red, but nothing changed:** run ten times by hand. If the table says "not harmed", add the ten-run export and the red run's own result file.

The rules are in `docs/decisions/noise-and-comparing-runs.md` and `docs/decisions/ci.md`. [`evals/README.md`](../evals/README.md) explains them in practice: which checks are guarded and why a check right in 9 of 10 runs can't decide a CI run, and which runs go into the baseline (not every run: green runs never do).

*As of 02.12.2026: baseline `eval-4.8-repeat10.json` from 25.11.2026.*

---

## Tests

### 8. Which kinds of tests and evals do we have, and where do they live?

Does it call the model? Then it's an eval, in `evals/`: the answers vary, so runs are repeated, and each run costs money. Otherwise it's a test (vitest): the same result every run, free, run by `npm test`. A test's level says how much of the system runs for real:

| Kind | What runs for real | Where |
|---|---|---|
| unit test | one function or file | next to its file, e.g. `src/3-erp/erp-stage.test.ts` |
| integration test | our ERP client against a real HTTP server | `tests/integration/` |
| component test | the whole pipeline, with the model and the ERP replaced | `tests/component/` |
| end-to-end test | everything, entered where a user enters | `tests/e2e/`, from Module 8 |
| contract test | the mock ERP's answers against `contracts/erp-api.json` | `mock-erp/server.test.ts` |
| eval | the extractor with the real model | `evals/` |

The vitest files in `evals/` and `mock-erp/` test the eval's own code and the mock, so they stay next to their files.

*As of 02.12.2026, Module 4.9.*

---

## Golden set

### 4. `POLICY.md` or `LABELLING.md`?

`POLICY.md` decides what the right answer is: the business rules (R-01, R-02, …), versioned, decided by the business owner. `LABELLING.md` decides how that answer is written in the golden set, so that two annotators write the same thing. The model sees neither file.

To tell them apart, ask: could two annotators who agree on the business still write different things? Yes → `LABELLING.md`. No → `POLICY.md`.

| Email text | `POLICY.md` | `LABELLING.md` |
|---|---|---|
| „Bitte bestätigen Sie die Stornierung bis Freitag." | a Frist (R-12) | write `"bis Freitag"`, without the full stop |
| „Lieferung bis zum 15.04." | not a Frist, a delivery date (R-12) | nothing to write: `null` |

---

### 7. Why is a deadline not an escalation signal?

A deadline goes into its own field, `deadlineStated`, not into `escalationSignals` as a fifth value. There are two reasons:

- **A deadline has words the clerk needs:** „bis morgen“ and „innerhalb von drei Werktagen“ are different jobs. A signal is only yes or no.
- **One fact in two fields can contradict itself:** `escalationSignals: ["deadline"]` next to `deadlineStated: null`.

`deriveMessageUrgency` reads both fields (`POLICY.md` R-13).

---

## Extraction

### 5. How do we make sure the answer fits the schema?

It is checked twice:

| Where | Who | What it checks |
|---|---|---|
| Anthropic's servers, while the model writes | constrained decoding: only tokens that keep the answer valid can be chosen | types, enum values, required fields, no extra fields |
| our machine, after the answer arrives | the AI SDK, with the full Zod schema | also `.min(1)`, value ranges, `.refine()` |

A failed check throws `NoObjectGeneratedError`. Nothing retries, and the model never sees the error.

Both checks cover the shape only. `orderNumbers: ["A-99999"]` for an email about A-61150 passes both; only the eval catches it.

---

## Words used in this project

Each word below has one meaning in this project, and `CLAUDE.md`, `README.md`, code comments and commit messages use it in that meaning (since 4.9). Where a word has two meanings elsewhere, the row says which one is meant here, and the text always qualifies the word. Wordings that were replaced are listed under **Changed terms**, below the table.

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
| field | One part of the extraction. Seven are checked: `intents`, `requestedAction`, `orderNumbers`, `customerNumbers`, `escalationSignals`, `deadlineStated`, `urgency`. `urgency` is not in the model's answer: the eval passes the answer through stage 2 (`deriveMessageUrgency`) and checks the result. |
| Zod schema | `emailExtractionSchema` in `src/1-extraction/schema.ts`: the full definition of an extraction, including rules that JSON Schema can't express. |
| JSON Schema | A standard format for describing JSON. The AI SDK converts the Zod schema into it, and that copy is what Anthropic receives. |
| token | The unit a model writes in: a word or a piece of one. |
| eval | A measurement that calls the model: promptfoo sends the 22 golden emails through the extractor and grades every field of each answer. The answers vary, so runs are repeated, and each run costs money. "Eval of the whole pipeline" names an eval that would grade the pipeline's result instead; we have none (`docs/decisions/erp-stage.md`). |
| eval run | One pass of all 22 golden emails through the extractor: 22 API calls, about 12.5 US cents. |
| check | One assertion on one email, such as E-08 `deadlineStated`. 22 emails × 8 assertions = 176 checks per eval run. |
| guarded check | A check that was right in all ten baseline runs. If it is wrong in a CI run, the gate turns red. The baseline decides per email which checks are guarded: 165 of 176 today. |
| coarse check, finer check | A coarser check compares less detail than the answer holds, so more answers count as the same. For a deadline, from fine to coarse: its wording, whether there is one, the urgency it leads to. A coarser check wobbles less and is guarded more often, but misses every error it can't tell apart. |
| field comparison | One field check on one email. 22 emails × 7 fields = 154 per eval run. `schemaValid` is not counted: it has no label, and a broken answer already fails all seven field checks. |
| baseline | Ten eval runs of the unchanged extractor, stored in `evals/baseline/`. Every comparison is made against it. |
| gate | The step at the end of a CI run that compares its one eval run with the baseline and decides green or red. |
| CI | GitHub Actions running `.github/workflows/ci.yml` on every push, every night and on demand. Not a pipeline, and not CI/CD: nothing is deployed. |
| CI run | One run of the CI workflow: type check, tests (vitest), one eval run, then the gate. On a push, the eval run and the gate only when the push changed an eval input; scheduled and manual runs always run them. |
| eval input | A file whose change can move an eval run or the gate's verdict: every file under `evals/`, every file the eval's entry points import (as the TypeScript compiler resolves them, so `src/2-message-urgency/message-urgency.ts` too), and `package.json`, `package-lock.json`, `tsconfig.json`, the CI workflow. A push that changes none runs no eval (`evals/eval-inputs.ts`). |
| workflow | Always qualified: the CI workflow (`.github/workflows/ci.yml`); a workflow in Anthropic's sense (predefined code paths, as opposed to an agent that picks its own steps; the pipeline is one, `docs/decisions/erp-stage.md`); an n8n workflow (Module 14). |
| test (vitest) | One `test(...)` block in a `*.test.ts` file. Same result every run, free, pass or fail; never calls the API. Its level says how much of the system it runs (entry 8). |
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
| 30.11.2026 | "Stage 1–5" in entry 5 | "Station 1–5" | Those are stations of one model request, not pipeline stages. |
| 30.11.2026 | "workflow" alone | "CI workflow", "workflow in Anthropic's sense", "n8n workflow" | Three different things. |
| 30.11.2026 | "end-to-end test" for the test of the pipeline cases | "pipeline test" (a component test) | An end-to-end test enters where a user enters (Fowler, Clemson, Richardson); this one starts at `processEmail` with the model replaced. |
| 30.11.2026 | "the planned end-to-end eval" | "an eval of the whole pipeline" | "End-to-end" names only the test level. Eval writing also uses it for grading a whole pipeline (Anthropic's RAG cookbook prints "Evaluating End-to-End"). |
| 30.11.2026 | test "layers" | test "levels" | The usual name for unit, integration, component and end-to-end tests. |
| 02.12.2026 | "unit tests" for every vitest test (CI step, `README.md`, this file) | "tests (vitest)" | Since 4.9, `tests/` holds integration and component tests too. |
| 02.12.2026 | "pipeline test", "pipeline case" (`tests/component/pipeline-cases.test.ts` and `pipeline-cases.ts`) | "policy test", "policy case" (`tests/component/policy-cases.test.ts`, one file) | The other component test runs the same pipeline; what sets this one apart is that it checks the code against `POLICY.md` as Felix reads it. |
| 02.12.2026 | "expected outcome" for what a policy case states (`ExpectedOutcome`) | "expected result" (`ExpectedResult`) | "Outcome" means what one order lookup gives the clerk (R-16); an expected result holds one outcome per order. |
| 04.12.2026 | `tests/component/policy-cases.test.ts` for the policy cases and the policy test together | `tests/component/policy-acceptance-cases.ts` (the cases) and `tests/component/process-email-against-policy-cases.test.ts` (the policy test) | A file named `x.test.ts` reads as the test of `x.ts`, so the old name read as a test of the cases themselves. The new names say what the cases are and what the test runs. Not `policy-cases-decided-by-felix.ts` (briefly used the same day): code names roles, not people. |
| 04.12.2026 | "Felix" and "Claude" for who decides or writes something, in code comments | "the policy owner", "the code's author" | A company names roles; people change jobs. `docs/decisions/` and commit messages still say who decided what. |
| 04.12.2026 | "the model request" for what `processEmail` gets passed in (`ExtractEmail`); "fake model request" in tests | "the extractor"; "fake extractor" (`fakeExtractor`) | What is passed in is `extractEmail` or a fake of it, and the extractor is `extractEmail`. "Model request" still names the one request the extractor sends. |
| 04.12.2026 | "record" in four other meanings: documentation ("recorded in `CLAUDE.md`", step 4.9 "Records"); what the extractor puts into a field ("the extraction recorded", "recorded order number"); `POLICY.md`'s „festgehalten“ for an ERP outcome text; a check's history ("perfect baseline record") | "documentation", "documented"; "extracted"; "returns"; "right in all ten baseline runs" or "guarded" | "Record" keeps one meaning: a customer record or an order record in the ERP's data. Older text, such as commits and the roadmap's revision history, keeps the old wording. |
| 04.12.2026 | `src/entry-points/` for the folder of what `npm run` starts | `src/scripts/` | "Entry point" is the wider term: the promptfoo provider is one too, and Modules 7 and 8 bring the application's own. The folder holds developer scripts only. "Entry point" keeps its meaning. |
| 04.12.2026 | "dump the request body", "the dumped body"; `npm run dump:reference`, `npm run dump`, `dump-body.ts` | "write the request body reference", "the request body reference"; `npm run write:request-body-reference`, `write-request-body-reference.ts` | The name says what the file is for, not how it is made. Not "snapshot": that word already means a fixed model version. `npm run dump` (any other path) was dropped; `git checkout` undoes a look at the reference. |
