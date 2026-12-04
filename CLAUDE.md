# CLAUDE.md

## Goal

Felix uses this project to learn how AI engineering is done in a company,
for Felix's next job (04.12.2026, Felix's decision). So every decision is made
as it would be in a corporate codebase with a team, other teams and an owner
for each part, not as is cheapest for one person working alone: names,
ownership, code comments, documentation, tests, CI, security and review
practice as a company would have them. When the realistic way costs extra
work here, take it and say what it buys in a team. This goal outranks the
reasons in older entries of this file that rest on "one person works on
it"; such a decision is revisited when its area is next touched.

- Bound (Felix's standing limit, documented 04.12.2026): the extra work has
  to teach something a simpler setup wouldn't. Where both teach the same
  lesson, take the simpler one and say what the realistic one would add.
- Exceptions (Felix's call): no feature branches and no pull request
  approvals. Commits go straight to main; CI still runs on every push (CI
  (Module 3.8)).
- Code and docs name roles, not people: the policy owner (owner of
  POLICY.md and of everything decided from it: golden labels, the policy
  cases' expected results), the code's author. Ownership is documented in
  .github/CODEOWNERS. This file and commit messages still document who
  decided what (Felix, Claude).

## What this is

German B2B email triage ("Auftragsklärung"). Extraction → derived urgency →
ERP stage (Module 4) → (later) retrieval, reply drafts, approval queue; evals
throughout. Built module by module.

Since Module 4.7 one function, the processing pipeline, joins the two halves:

- Pipeline: src/process-email.ts (`processEmail`): email text, sender
  address and lookup day in; the extraction, both urgencies and the ERP
  stage result out. See Pipeline (Module 4.7). Entry point:
  src/scripts/process-golden-email.ts (`npm run
  process:golden-email`), one golden email from a sender address typed in.
- Extractor: src/1-extraction/extract.ts (`extractEmail`, one model
  request); its answer is the extraction, which src/2-message-urgency/message-urgency.ts
  (`deriveMessageUrgency`, R-13) reads. Entry points: the promptfoo
  provider (`npm run eval`, all 22 golden emails) and
  src/scripts/process-golden-email.ts (one, through the whole pipeline).
- Deleted on 04.12.2026 (Felix's decision, after Claude compared the two
  scripts): src/entry-points/extract-golden-set.ts (`npm run
  extract:golden-set`), the extractor-only runner over the golden set.
  - Why: it sent the same 22 requests as `npm run eval`, at the same
    cost (about 12.5 US cents), and graded nothing. The eval also grades
    every answer, stores it (`npx promptfoo view`; the export command
    under Commands prints every answer) and fails a schema-breaking
    answer with its raw text (Eval harness). A second runner was a
    second place to change with extractEmail's signature (Pipeline
    (Module 4.7), the seam).
  - What went with it: the whole error printed for each failed email,
    Zod's issues included. process-golden-email.ts still prints it, for
    one email.
  - Read it in git history: `git show
    87c1d9a:src/entry-points/extract-golden-set.ts`.
- ERP: src/3-erp/erp-stage.ts (`runErpStage`, R-14 to R-16) with
  src/3-erp/erp-client.ts (HTTP, see ERP client (Module 4.5)) or a fake;
  src/scripts/utils/config.ts reads `ERP_BASE_URL`. Entry point:
  src/scripts/process-golden-email.ts, through the whole pipeline
  (Pipeline (Module 4.7)).
- R-17 (Module 4.6): `deriveUrgencyAfterLookup` in
  src/4-urgency-after-lookup/urgency-after-lookup.ts reads
  both halves' results and a lookup day passed in;
  src/scripts/utils/calendar-date.ts turns an instant into that day.
  processEmail calls deriveUrgencyAfterLookup; see Urgency after the
  lookup (Module 4.6).
- Where these files sit inside src/: Conventions, "Inside src/".

## Stack facts — verified, do not re-derive

- Structured output on Anthropic goes via `output_config.format.schema`. Not a
  synthetic tool, not `tools`/`tool_choice`. Verified in the request body as sent;
  see docs/request-body-reference.json.
- AI SDK 7 (`ai@7`, `@ai-sdk/anthropic@4`): `generateText` + `output: Output.object()`.
  No auto-retry on validation failure — failures throw `NoObjectGeneratedError`.
- Zod constraints beyond type and enum do not survive into the emitted JSON Schema.
  `.min()`/`.max()` are demoted to prose inside `description` (verified twice:
  `confidence` bounds, `intents` minItems). `.refine()` cannot be expressed at all.
  Only `type`, `enum`, `required` and `additionalProperties` are server-enforced.
  Everything else is a request to the model, caught by Zod on the return path. Check
  the request body reference before assuming otherwise.
- claude-sonnet-5 returns 400 for non-default `temperature`, `top_p` or `top_k`. Never
  send them.
- claude-sonnet-5 runs adaptive thinking by default at effort high. There is no
  thinking budget and no off switch. Run-to-run variance is therefore irreducible by
  configuration: measure it with repeated runs, do not try to eliminate it.
  Measured in 3.7: see Noise and comparing runs.
- Anthropic `output_tokens` already includes thinking tokens. Gemini's
  `thoughtsTokenCount` is additive on top of `candidatesTokenCount`. Do not sum them
  the same way.
- tsx and vitest strip types without checking them. `npx tsc --noEmit` is the only
  type check. tsconfig.json has no `include`, so it checks every .ts file in the
  repo, test files included.
- vitest 5.0.1 needs vite as a required peer; npm installs it automatically. A fresh
  `npm install` of vitest 5.0.1 crashes npm 10.9 ("Cannot read properties of null
  (reading 'edgesOut')"); npm 11 installs it. `npm ci` from today's lockfile needs
  npm 11 too: npm 10.9.9 refuses it as out of sync ("Missing:
  @modelcontextprotocol/server@2.4.0 from lock file"), npm 11.21.2 installs it
  (both checked 11.11.2026 in a scratch copy, Node 22.23.4). In CI, install with
  `npm ci`.
- promptfoo 0.123.0 loads .ts files (provider, test generator, assertion) by
  registering tsx itself; imports with `.js` names resolve to the `.ts` files, as
  under tsx and vitest. No withheld install script is needed for this.
- promptfoo loads `.env` from the working directory on startup (dotenv, no
  override: a variable already set in the shell wins). npm scripts run in the repo
  root, so `npm run eval` gets the key from the repo's .env. Never use a config
  `env:` block: promptfoo copies the config into every results file. Checked in a
  scratch copy: the key appears in no results file, database entry or log.
- A `file://` provider in a YAML config must be a class: promptfoo calls `new` on
  the default export. Plain functions only work from a TypeScript config.
- promptfoo retries a provider error whose message mentions a rate limit (up to 3
  times, about a minute apart), on top of the AI SDK's own `maxRetries: 2`.
- `--retry-errors` crashes with this layout (it resolves the provider path against
  the working directory, not evals/). Use `--filter-errors-only <eval id>`.
- promptfoo is pinned; ignore its update notice. An upgrade is its own commit.
- promptfoo's response cache only applies to its built-in model providers. The
  custom provider calls extractEmail directly, so its answers are never cached:
  checked in 3.7, evals without `--no-cache` still sent every request. The flag
  stays in the script; it is harmless.
- `--repeat <n>` runs every test case n times inside one eval: one eval ID, 22·n
  results, and the metric boxes count all of them. testIdx runs case by case
  (E-01's n repeats first), so the k-th result of a case is its repeat k. The CLI
  table shows 25 rows. The web view has no per-case summary across repeats; its
  search box searches outputs, not descriptions.
- `--filter-errors-only <id>` re-runs the test case, not the missing repeat: in a
  new eval, as often as `--repeat` says (once without it). It cannot fill a gap in
  a repeated eval; after an ERROR, re-run the whole eval.
- `promptfoo eval -o <file>.json` writes the same shape as `promptfoo export eval`;
  evals/report.ts and evals/gate-cli.ts read both. Checked in 3.8.
- promptfoo 0.123.0 reads `PROMPTFOO_FAILED_TEST_EXIT_CODE` (default 100): the exit
  code when the pass rate is below `PROMPTFOO_PASS_RATE_THRESHOLD`. CI sets it to 0,
  so wrong emails and ERRORs no longer fail the eval step; a broken config still
  does. On GitHub (`GITHUB_ACTIONS` set) promptfoo prints `::notice::` progress
  lines, which GitHub shows as annotations.
- GitHub Actions (06.10.2026): runner image ubuntu-24.04, `setup-node` with
  `node-version: 24` gives Node 24.21.0 and npm 11.19.0 (the same npm as locally,
  so the same `allowScripts` warnings). `npm ci` takes 40–47 s of a 57–74 s run.
- A secret that does not exist becomes an empty string: `ANTHROPIC_API_KEY` is
  empty and Anthropic answers 401 `x-api-key header is required` for all 22 emails
  (22 ERRORs, gate: no verdict). Re-running that run after storing the secret
  picked up the new secret (06.10.2026).
- `npm ci` in CI reports 15 `npm audit` vulnerabilities (06.10.2026), all deep in
  dev dependencies (mostly promptfoo's tree: simple-git, basic-ftp,
  source-map-js). Not a failure (exit code 0). Never `npm audit fix --force`: it
  may change major versions, promptfoo included. See Deferred design questions.
- `@ai-sdk/anthropic` 4.0.49 accepts `apiKey` or `authToken` (Bearer), but does
  not do Anthropic's workload identity federation exchange (only Anthropic's own
  SDKs read `ANTHROPIC_IDENTITY_TOKEN_FILE`). See Deferred design questions.

- TypeScript 7.0.2's npm package exports no JavaScript compiler API:
  `require("typescript")` has two keys (the version), no `ts.factory` or
  `ts.SyntaxKind`. Tools that build code with it crash although a peer range
  like `>=5.5.3` lets npm install them (@hey-api/openapi-ts 0.99.0: "Cannot
  read properties of undefined (reading 'AnyKeyword')"), and npm overrides
  cannot give a peer dependency a version of its own (ERESOLVE). Checked in
  4.5; see ERP contract (Module 4.5) for the generator chosen.

### Tool calling (Module 4.1; `ai` 7.0.93, `@ai-sdk/anthropic` 4.0.49)

Each fact says how it was checked: in the source (node_modules/ai/src), with a
fake fetch (no API), or in a real run of a 04_module/ script (deleted in 4.9;
read at the tag: `git show module-4:04_module/<file>`).

- `result.output` is parsed from the last step only, and only if that step's
  finishReason is `stop`, or is not `tool-calls` and has text
  (generate-text.ts lines 1563–1579). Otherwise reading it throws
  `NoOutputGeneratedError`. An answer with JSON text and a tool call ends in
  `tool-calls`: `text` holds the JSON, `output` throws. Source; real runs for a
  tool call only (throws) and for an extraction after a lookup (parsed from
  request 2); fake fetch for the mixed answer.
- `result.text` is the last step's text and never throws (an empty string if
  the loop stopped on a tool call). `result.toolCalls` and `result.toolResults`
  collect every step. Source.
- Without `stopWhen` the SDK sends one request. A tool with `execute` still
  runs; its result lands in `result.toolResults` and the model never sees it.
  With `stopWhen: isStepCount(n)` the SDK sends the result back and asks again,
  up to n requests. Fake fetch; the loop also in real runs.
- `toolChoice` on the wire: `auto` → `{"type":"auto"}`, `required` →
  `{"type":"any"}`, `{ type: "tool", toolName }` →
  `{"type":"tool","name":…}`, `none` → the provider removes `tools` and
  `tool_choice` from the body (15 input tokens; the model no longer knows the
  tools exist). Real runs.
- Forced tool use (`required` or a named tool) is accepted by claude-sonnet-5.
  Per Anthropic's thinking docs the answer then starts with the tool call,
  without thinking, and Claude Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1
  refuse forced tool use with a 400. Check this before changing the model ID.
  Real run for sonnet-5 (no thinking block, but `auto` had none either on that
  question); docs only for the rest.
- Tool inputs are not schema-enforced: a forced checkStockLevel came back with
  `{ orderNumber: 44821 }` (wrong field, a number). The SDK does not throw; it
  keeps the call with `invalid: true` in `dynamicToolCalls` (not
  `staticToolCalls`) and adds a `tool-error` part, so a hand loop over
  `staticToolCalls` never sees it. `strict: true` on the tool is the candidate
  fix; not tried (4.4). Real run; source and fake fetch for where it is kept.
- An error thrown in `execute` goes to the model as a `tool_result` with
  `is_error: true` and the content `Error: <message>`. Fake fetch.
- `toolsContext` values reach `execute` as `context` and never appear in the
  request body, so they can carry what the model must neither see nor set, such
  as the requester's identity (4.4). Fake fetch.
- Thinking blocks from a tool turn go back in the next request unchanged,
  signature included; the SDK does this. Real run.
- AI SDK 7 renames: `instructions` replaces `system` (deprecated, still
  works); `isStepCount` replaces `stepCountIs` (kept as an alias). Source.
  src/1-extraction/extract.ts passes `instructions` since 4.9 (the option of the same name
  too); the request body didn't change: the wire field stays `system`, as the
  request body reference shows (docs/request-body-reference.json).

## Conventions

- Terms: every word has one meaning in this project (4.9, Felix's request).
  docs/EXPLANATIONS.md, "Words used in this project", defines them (pipeline,
  stage, extractor, extraction, eval, check, guarded check, the test levels,
  workflow, …) and lists replaced wordings under "Changed terms". Use them in
  that meaning in code comments, docs and commit messages; a new term or a
  renamed one goes into that table in the same commit.
- Formatting (4.9): Prettier 3.10.1 with its defaults (.prettierrc.json is
  empty on purpose: double quotes, semicolons, trailing commas, 80 columns)
  plus .editorconfig. It covers TypeScript, JSON and YAML; .prettierignore
  leaves out Markdown (hand-wrapped prose and tables) and files that tools
  write (generated code, baselines, the request body reference, contracts/).
  In VS Code, .vscode/settings.json makes the Prettier extension format on
  save (.vscode/extensions.json recommends it). Claude Code writes without
  saving in VS Code: run `npm run format` before a commit; CI fails on
  unformatted files. The first run reformatted 21 files, with no change in
  behaviour, in a commit of its own. Prettier on its own, not through ESLint
  as in Felix's blueprint repository: ESLint has deprecated its formatting
  rules (v8.53.0), and Prettier's docs call eslint-plugin-prettier "generally
  not recommended" (4.9, Claude's call, Felix's OK).
- Use `messages`, never the `prompt` shorthand. "The prompt" as a term means the
  system prompt, the user message and the schema descriptions together — all three
  are sent to the model and all three can move a result.
- The system prompt is `DEFAULT_SYSTEM` in src/1-extraction/extract.ts. Do not inline it again;
  source indentation inside a template literal is sent over the wire.
- Urgency is derived in code (`deriveMessageUrgency` in src/2-message-urgency/message-urgency.ts
  and, after the ERP lookup, `deriveUrgencyAfterLookup` in
  src/4-urgency-after-lookup/urgency-after-lookup.ts), never asked of the model.
- The extractor extracts facts from the email. A decision that follows from
  extracted facts by a fixed rule is made in code, never asked of the model:
  urgency, and which ERP lookups run (see ERP stage). If a decision needs
  something the extraction doesn't contain, add a fact field, not a field that
  names the action.
- Golden eval labels derive from docs/POLICY.md (Module 3), never from the system
  prompt. Rewording a prompt must not be able to move a label.
- After changing DEFAULT_SYSTEM, schema.ts, or any generateText parameter: run
  `npm run write:request-body-reference`, then
  `git diff docs/request-body-reference.json`. Commit the regenerated reference in
  the same commit as the change that moved it. An unexpected diff means stop.
- Business rules live in docs/POLICY.md. A change that would move a golden label
  is a policy change: amend POLICY.md first, with a version bump, then the
  implementation. Never the reverse.
- Code values live in two places that nothing links: the enums in
  src/1-extraction/schema.ts and the mapping tables in docs/LABELLING.md (section
  Zuordnung). After renaming an enum value, update LABELLING.md by hand.
  evals/golden/cases.ts needs no reminder: it imports the enums and fails to
  load on a stale value.
- Tests: explicit `import { expect, test } from "vitest"`, no vitest config
  file. Where a test lives depends on how much of the system it runs (4.9,
  Felix's idea): a unit test is `<name>.test.ts` next to the file under test;
  an integration test (our ERP client against the mock ERP over HTTP) lives in
  tests/integration/; a component test (the pipeline, with the model and the
  ERP replaced) in tests/component/; the end-to-end test comes with Module 8 in
  tests/e2e/. The vitest files in evals/ and mock-erp/ stay next to their
  files: they test the eval's own code and the other team's system. No test
  calls the API. Golden values are imported from evals/golden/cases.ts, never
  copied into a test file; hand-written test values are invented. One
  exception (04.12.2026, Felix's request): each policy case shows a copy of
  its email's golden labels, so that it reads without cases.ts; the policy
  test checks every copy against cases.ts, so a relabelled email fails
  instead of leaving an old copy (ERP stage, Test data). Check every
  change with `npm test` and `npx tsc --noEmit`.
- Top-level folders are sorted by role, not by topic (4.5): src/ is our
  application, the code that runs when an email is processed (the pipeline
  and its entry points); evals/ measures it; mock-erp/ stands in for
  another team's system; contracts/ holds documents received from other
  teams; docs/ our specifications and documentation; tests/ the tests that run
  several parts together (4.9). A file that belongs to two topics (R-17
  reads extraction and ERP data) still has one role.
- Inside src/ (04.12.2026, Felix's call): one folder per stage, numbered
  in the order processEmail runs them, and one for the scripts.
  - src/process-email.ts (the pipeline) is the only code file directly
    in src/, so opening src/ shows where to start reading.
  - Stage folders: 1-extraction/, 2-message-urgency/, 3-erp/,
    4-urgency-after-lookup/. Each holds its files and their unit tests;
    file names inside carry no number. Numbered later on 04.12.2026
    (Felix's call; Claude had recommended folders without numbers):
    stages 2 and 4 sat directly in src/, apart in the listing, and
    folders alone would still sort them apart (scripts/ between them).
    The numbers make the listing show the pipeline's order. What they
    cost: the order is written twice, in processEmail and in the folder
    names, and nothing checks that the two agree; a stage inserted
    between two others renumbers every folder after it, with every
    import and documented path (stage 5 at the end, e.g. reply drafts in
    Module 6b, renumbers nothing). When stages run side by side, the
    numbers say less. A change to processEmail's order renames the
    folders in the same commit. Numbered folders are common in data
    pipelines (dbt, Kedro's `01_raw`) and in migrations, rare in
    TypeScript application code.
  - Stages 2 and 4 in two files (04.12.2026; Felix asked: rename
    urgency.ts to urgencies.ts, or one file per stage? Claude's
    recommendation, Felix's OK). The eval runs stage 2 for its urgency
    check, so every file stage 2 imports is an eval input (CI, Eval
    inputs). In one file with stage 4, whose types come from the ERP
    stage, src/3-erp/erp-stage.ts, erp-contract.ts and generated/erp-api.ts
    were eval inputs too, and every ERP change ran the paid eval; the
    compiler's list went from 17 files to 14. evals/eval-inputs.test.ts
    fails if stage 4 or a file in src/3-erp/ comes back into it. The
    `Urgency` type sits in stage 2, which defines the scale; stage 4
    imports it, as it imports the ERP stage's result type. Rejected:
    urgencies.ts. File names here are singular and name their topic
    (erp-stage.ts), and the file would still hold two stages with
    different inputs.
  - src/1-extraction/: stage 1, the extractor (extract.ts, schema.ts) and
    prefix-assignment.ts.
  - src/3-erp/: stage 3 (erp-stage.ts, erp-client.ts, erp-contract.ts,
    generated/).
  - src/scripts/: what `npm run` starts (process-golden-email.ts,
    write-request-body-reference.ts; extract-golden-set.ts until
    04.12.2026, see What this is). Pipeline
    code never imports from it. Called src/entry-points/ until 04.12.2026
    (renamed by Felix, Claude's recommendation): "entry point" is the
    wider term, the promptfoo provider is one too, and Module 7 and 8
    bring the application's own entry points (ingestion, the Next.js
    app), which won't live here. "scripts" says these are tools a
    developer starts by hand, each through one npm script. The term
    "entry point" keeps its meaning (EXPLANATIONS.md, terms).
  - src/scripts/utils/: the files only the scripts use, which are
    imported, not started (config.ts, calendar-date.ts, outcome-texts.ts).
    `utils` is the common name for such a folder (Felix's call, Claude's
    recommendation); `lib/` was the other candidate, but it pairs with a
    `bin/` next to it.
  src/README.md shows the tree; EXPLANATIONS.md entry 10 points to it.
  Unit tests stay next to their files. File names kept their erp- prefix,
  so searches and older documentation still find them. Why: src/ held the
  pipeline's core next to helpers that only an entry point uses, with
  nothing to tell them apart, and Felix found the core hard to find
  (04.12.2026). In 4.5, src/erp/ alone was deferred until about eight
  ERP files (Claude's recommendation); the core being hard to find is the
  better reason, and the subfolders don't wait for a file count. Still
  rejected (4.5): a top-level erp/ with the mock nested inside (Felix's
  proposal then), because it splits our application over two folders and
  mixes it with the stand-in. outcome-texts.ts leaves
  src/scripts/utils/ once the approval queue shows the texts
  (Module 8).
- The golden set and the code that compares
  model output with golden labels live in evals/golden/ (cases.ts, compare.ts,
  deadline.ts; moved from src/golden/ in 4.5) and are never called by the
  pipeline. Tests and entry points may import them (message-urgency.test.ts,
  process-golden-email.ts).
  evals/assertions/fields.ts only applies those helpers per field for
  promptfoo.
- contracts/ holds documents other teams own (contracts/erp-api.json, the
  ERP's OpenAPI document): never edited, replaced as a whole.
  Each side of a contract generates its own code from them (npm run
  erp:generate): src/3-erp/generated/ for our application, mock-erp/generated/
  for the mock. Never edited by hand, committed, and checked by CI against
  a fresh generation.
- mock-erp/ stands in for an outside system (Module 4.3): neither pipeline nor
  eval code. It imports nothing from src/: its contract is its own
  generated copy (mock-erp/generated/), so the document is the only link
  between the two sides (taken from Felix's earlier work project, 4.5). Pipeline
  code in src/ never imports mock-erp/; tests may start it as the stand-in
  ERP (tests/integration/erp-client.test.ts, 4.5).
- Everything promptfoo loads lives in evals/ (config, providers/, assertions/,
  golden-tests.ts, which loads golden/); nothing in src/ imports promptfoo. evals/report.ts,
  evals/gate.ts, evals/gate-cli.ts and evals/baseline/ live there too but are not
  loaded by promptfoo: they read exported evals.
- Comments describe what the code does now. Work that a later module does
  is marked `// TODO(Module 4.6): short description`, so a search for TODO
  lists all of it. Work that waits for an outside event names the event:
  `// TODO(when @hey-api/openapi-ts supports TypeScript 7): …`
  (orval.config.ts).
- Comment blocks of more than a few lines: one clause or short sentence
  per line, and a title in quotes above each part (`// "When a case
  fails"`), as in tests/component/policy-acceptance-cases.ts (04.12.2026,
  easier to scan). Short comments stay wrapped. Older blocks change when
  they are next rewritten.
- A comment that cites a POLICY.md rule says in plain English what the rule
  decides at that spot, then the ID in brackets as the pointer: "the
  urgency of the message alone, from escalation signals and a stated
  deadline (R-13)", never a bare "then R-13" or "(R-14 to R-16)". Code
  reads without POLICY.md; POLICY.md is for a rule's exact wording and
  edge cases. No rule titles: they are German, and some only name a topic
  (R-13 „Dringlichkeit“). Test names keep `R-15: <what happens>`, complete
  after the colon. Older comments were reworded in 4.7 (one comments-only
  commit); CLAUDE.md's own older text was not, new text follows the rule.
- Exported functions get a JSDoc comment (`/** … */`), so VS Code shows it
  on hover. New and rewritten functions get one; older functions when they
  are next rewritten, not for a rename.
- Functions are named with a verb (`normaliseOrderNumber`,
  `revealOrderOnlyToOwner`, `runErpStage`), values with a noun. Older names
  change when the function is next rewritten.
- Booleans start with `is` or `has`: variables, parameters, fields and
  functions that return one (`isOwnOrder`, `hasSameItems`,
  `isDeadlineQuoteMatch`). Names fixed by an outside format stay as they
  are (promptfoo's `pass`).
- No abbreviations in names, callback parameters included: `request`,
  `response`, `context`, `error`, `(order) => order.orderNumber`, never
  `req`, `res`, `ctx`, `err` or `(o) => …`; `(first, second)` for a sort
  comparator, `runIndex` or `index` for a counter. If the parameter's name
  would shadow the variable being assigned, the variable says which item
  it is: `const matchingCustomer = customers.find((customer) => …)`.
  Allowed: established acronyms (ERP, URL, JSON, API, `id`), names fixed
  by an outside format (promptfoo's `testIdx`, `process.env`) and
  src/3-erp/generated/ and mock-erp/generated/. Applies to the whole repo (renamed 26.10.2026); no
  linter checks it.
- Pipeline functions return data and print nothing. Entry points decide what to
  show: process-golden-email.ts prints, the promptfoo provider reports to promptfoo.
- README.md is the repository's public front page (since 4.7). Its numbers come
  from this file and its Status table follows the roadmap. When a commit changes
  a number README.md quotes, a module's status or a command it lists, update
  README.md in the same commit.
- Teaching scripts and practice files live in a folder of their own only
  while their step lasts and are deleted when it ends; the module's tag
  keeps them (Felix's rule: leftover practice files next to the real code
  confused him). 04_module/ (the 4.1 scripts, the 4.3 node:http example, the
  4.5 OpenAPI and orval practice, try-erp-client.ts) was deleted in 4.9:
  `git show module-4:04_module/<file>`. The 4.1 scripts called the API
  directly, with no fake switch (Felix's decision, 4.1: easier to read is
  worth the occasional cent).

## Observed numbers (20-email set, module-2 tag)

- Input: ~1890–2000 tokens per email
- Output: 75–484 tokens per email; reasoning tokens 0 on clean cases, 200–350 on
  hard ones
- All 20 schema-valid

## Observed numbers (22-case set, first promptfoo run, 29.09.2026)

- All 22 schema-valid. 18 s at promptfoo's default concurrency of 4.
- Input: 1892–2004 tokens per email, 42,924 in total
- Output: 75–594 tokens per email (mean 178), 3,920 in total. Highest: E-17 594,
  E-18 430, E-16 251. Lowest: E-05 and E-19, 75 each.
- Cost of one full run: about 12.5 US cents ($2 / $10 per million input / output
  tokens for claude-sonnet-5; output includes thinking).

## Observed numbers (22-case set, 3.6 baseline, 01.10.2026)

- Single-run baseline until 3.7: eval-iSz-2026-10-01T16:56:58, 0 errors.
  Tokens 42,924 input / 3,961 output, about 12.5 US cents.
- Correct out of 22: schemaValid 22, intents 20, requestedAction 21, orderNumbers
  19, customerNumbers 21, escalationSignals 22, deadlineStated 22, urgency 22.
  Field comparisons 147/154 (95.5%; the 3.3 annotator agreement was 148/154 on the
  same seven fields, but it measured the policy's clarity, not the model). Cases
  with every field right: 16/22.
- The 29.09 answers (eval-qe7-2026-09-29T16:58:53), graded with the same checks in
  a scratch copy: 146/154, 15/22 cases. Same misses as the baseline in E-07, E-14,
  E-16, E-18, E-21; differences: see Golden set, seen in the first runs.

## Observed numbers (22-case set, 3.7, ten runs, 02.10.2026)

- Baseline until 25.11.2026: eval-6y4-2026-10-02T13:59:42 (`--repeat 10`; in
  the repo from 3.8 to 4.8 as evals/baseline/eval-3.7-repeat10.json, since then
  in git history only), 220
  results, 0 errors. Tokens 429,240 input /
  40,425 output, about 1.26 US dollars.
- Correct out of 220: schemaValid 220, intents 195, requestedAction 210,
  orderNumbers 198, customerNumbers 210, escalationSignals 220, deadlineStated 212,
  urgency 220. Answers with every check right: 159/220.
- Per run (run k = the k-th result of each case): field comparisons 148, 146, 145,
  146, 145, 146, 148, 146, 147, 148 (145–148 of 154); emails fully right 17, 15,
  15, 15, 16, 16, 17, 15, 16, 17 (15–17 of 22). The 01.10 (147, 16) and 29.09
  (146, 15) runs lie inside this range.
- Of 176 checks per run, 165 were right in all ten runs, 6 wrong in all ten and 5
  changed (Golden set, seen in the 3.7 ten runs). Only the 5 move a run's total;
  the 6 cap it at 148.

## Observed numbers (4.7, E-06 through the pipeline, 17. and 19.11.2026)

Felix's runs of `npm run process:golden-email -- E-06 <sender>` on his Mac,
real model, mock ERP with mock-erp/data.json.
- 19.11.2026, lookup day 2026-11-19, mock running:
  einkauf@kessler-fluidtechnik.example → customer K-51320, A-44821
  in_progress, promised 2026-11-06, urgency low → medium (raised by R-17);
  bestellung@wendt-maschinenbau.example → customer K-58047, A-44821 „Kein
  Auftrag mit dieser Nummer für diesen Kunden.“, low;
  info@unbekannt.example → „Absender ist keinem Kunden zugeordnet.“, low.
  The module's done-when was met.
- 17.11.2026, mock stopped, the same three senders: `no_connection …
  ECONNREFUSED` on stderr, „Auftragsbestand nicht erreichbar.“, low each
  time; the model request ran anyway.
- The six extractions of E-06 were all right. requestedAction: „Status der
  Bestellung A-44821 mitteilen“ 3×, „Status der Bestellung mitteilen“ 2×,
  „Versandstatus zu Bestellung A-44821 mitteilen“ 1×. 1,957 input tokens
  each; 98–134 output tokens.

## Observed numbers (22-case set, 4.8, ten runs, 25.11.2026)

- Baseline since 25.11.2026: eval-NyC-2026-11-25T12:51:55 (`--repeat 10`,
  evals/baseline/eval-4.8-repeat10.json), 220 results, 0 errors. Tokens
  429,230 input / 39,592 output, about 1.25 US dollars, 2 min 5 s. Run because
  E-08's text changed (Golden set); the extractor is unchanged since 3.7.
- Correct out of 220: schemaValid 220, intents 195, requestedAction 211,
  orderNumbers 199, customerNumbers 210, escalationSignals 220, deadlineStated
  215, urgency 220. Answers with every check right: 161/220.
- Per run: field comparisons 147, 148, 145, 148, 147, 146, 147, 148, 147, 147
  (145–148 of 154, as in 3.7); emails fully right 16, 17, 15, 17, 16, 15, 16,
  17, 16, 16 (15–17 of 22, as in 3.7).
- Of 176 checks per run, 165 were right in all ten runs, 5 wrong in all ten and
  6 changed:
  - Wrong in all ten: E-07 orderNumbers `["78432"]`; E-16 intents (adds
    `complaint`; also `other` in 5); E-18 intents (adds `order_status`; once
    `order_status` alone); E-21 K-62418 in orderNumbers, customerNumbers empty.
  - Changed between runs: E-08 deadlineStated 8/10 ("Freitag" 2×); E-12 intents
    6/10 (adds `complaint` 4×); E-12 orderNumbers 9/10 (`[]` 1×); E-12
    deadlineStated 7/10 ("30.04." 3×); E-14 requestedAction 1/10 (null once;
    wrong in all ten in 3.7); E-17 intents 9/10 (`other` 1×).
- E-08 with „Bestellung 52880“ next to „Kundennummer 66017“: orderNumbers
  `["52880"]` and customerNumbers `["66017"]` in all ten runs, so the model
  keeps both unprefixed numbers apart (R-09 Stufe 2).
- Against 3.7, per check with the table (Noise and comparing runs): no check of
  the 21 unchanged emails moved far enough to count. E-14 requestedAction
  0/10 → 1/10 and E-12 deadlineStated 4/10 → 7/10 are within chance.

## Observed numbers (22-case set, CI, from 06.10.2026)

- First CI eval runs on main (one run each, gate green): 06.10 eval-nmJ 16/22
  emails, 147/154 fields (the 6 always-wrong checks plus E-12 deadlineStated
  "30.04."); 07.10 eval-OL4 17/22, 148/154 (the 6 only). Both inside the 3.7 range.
- Scheduled runs (the false-alarm count, see Gate false alarms under Deferred
  design questions): 08.10 eval-ot3, gate green, 17/22 emails, 148/154 fields
  (the 6 always-wrong checks only), inside the 3.7 range. Due at 03:17 UTC,
  started at 10:43 UTC: 7 h 26 min late (GitHub documents delays under load).
  08.–16.10 (runs #8 to #22, read off the Actions list on 17.10): one scheduled
  run every day, none dropped, all nine green; started 5 h 00 min to 7 h 44 min
  late (08:17–11:01 UTC). False alarms so far: 0 in 9 scheduled runs.
- Tokens per run 42,924 input / 3,937–4,189 output, about 12.5–12.8 US cents. Eval
  step 15–17 s at concurrency 4; whole CI run 57–83 s.
- Step 5 demo (branch demo/break-prompt, deleted afterwards): removing "Do not
  include requested or promised delivery dates." from the deadlineStated
  description made E-10 answer deadlineStated "15.04." (label null), and urgency
  followed (medium, label low). Both checks were 10/10 in the baseline: gate red.

## Commands

- `npm test` — runs every \*.test.ts file once (vitest); no API calls
- `npm run format` — Prettier formats every file it covers (see Conventions);
  `npm run format:check` only reports, as CI does; no API calls
- `npx tsc --noEmit` — type check; the only one
- `npm run golden:check` — validates the golden set and reports how many cases are labelled
- `npm run golden:coverage` — which golden emails exercise each situation of evals/golden/situations.ts, and the situations no email has yet (no API)
- `npm run write:request-body-reference` — one API call, writes the exact
  wire payload to docs/request-body-reference.json (then `git diff` it; see
  Conventions). For a look without keeping the result: run it, read the
  diff, `git checkout docs/request-body-reference.json`. Until 04.12.2026
  `npm run dump:reference`, with `npm run dump` for any other path through
  the variable DUMP_REQUEST_BODY_PATH, which extract.ts read. Now the path
  is a constant in src/scripts/write-request-body-reference.ts, which
  passes extractEmail a `fetch` that writes the body (Claude's
  recommendation, Felix's OK): pipeline code (everything outside
  src/scripts/) no longer reads an environment variable or writes files,
  so no setting can make it write customer emails to disk.
- `npm run eval` — promptfoo runs the 22 golden cases through extractEmail (22 API
  calls, about 12.5 US cents). Pass options after `--`: `--filter-first-n 1`,
  `--filter-pattern 'E-1[45]'`, `--filter-errors-only <eval id>`. Exits with code
  100 (silently) when any case fails.
- `npm run eval -- --repeat 10` — every case ten times in one eval (220 API calls,
  about 1.25 US dollars, about 3 minutes). The baseline and every experiment run
  this way (see Noise and comparing runs).
- `npm run eval:report -- <export.json>` — evals/report.ts over an exported eval:
  checks not right in every run, totals per run and over all runs, intent
  confidences next to the labels. No API call; refuses an eval with ERRORs.
- `npm run eval:gate -- <export.json>` — the CI gate (see CI) on one eval run
  against every export in evals/baseline/. No API call. Exit code 0 green, 1 red,
  2 no verdict.
- `npm run eval:needed -- <commit before> <commit after>` — whether a push
  from the first to the second commit needs the eval (see CI, Eval inputs),
  with the changed eval inputs. No API call. Try `npm run eval:needed --
  HEAD~1 HEAD`.
- Every model answer of an export, indented (no API call):
  `node -e 'const data=JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")); for (const result of data.results.results.sort((first,second)=>first.testIdx-second.testIdx)) console.log(result.testCase.description, JSON.stringify(result.response?.output, null, 2))' <export.json>`
- `npx promptfoo view` — browser view of past runs: accuracy per field above the
  results, Display → Failures, details per case (Evaluation and Metadata tabs)
- `PROMPTFOO_DISABLE_TELEMETRY=1 npx promptfoo export eval <eval id> -o <file>` —
  a stored run as JSON; no API call
- `npm run erp` — the mock ERP on 127.0.0.1:4100 until Ctrl+C (see Mock ERP
  (Module 4.3)); no API call. Try
  `curl -s -w "\n%{http_code}\n" http://127.0.0.1:4100/orders/A-44821`.
- `npm run erp:generate` — orval regenerates src/3-erp/generated/erp-api.ts and
  mock-erp/generated/erp-api.ts from contracts/erp-api.json (see ERP
  contract (Module 4.5)); no API call. CI runs it too and fails if the
  result differs from the commit.
- `npm run process:golden-email -- <golden case id> <sender address>`,
  e.g. `-- E-06 einkauf@kessler-fluidtechnik.example`: one golden email
  through processEmail (see Pipeline (Module 4.7)) against ERP_BASE_URL
  (start `npm run erp` first), lookup day today in Germany. One API call,
  about half a US cent. Problems for developers go to stderr; with
  `ERP_BASE_URL=http://127.0.0.1:4100/api` in front: a wrong base URL; with
  the mock stopped: no connection.

## Eval comparison (Module 3.4)

How a model output is compared with a golden label from 3.6 on. Each function is
tested in the .test.ts file next to it.

- Lists (`intents`, `orderNumbers`, `customerNumbers`, `escalationSignals`):
  `hasSameItems` in evals/golden/compare.ts. Order is ignored; duplicates count
  (both sides are sorted, not turned into a Set), so a doubled value in the output
  fails. Identifiers are compared exactly, without tolerance.
- `intents`: reduced to their code values with `intentTypes` first. Confidence is
  dropped, not used as a filter; the 0.5 cut stays in schema prose (see Open
  experiments).
- `deadlineStated`: presence (null vs. text) is a separate check, because a missed
  or invented deadline moves urgency (R-13) and a wording difference does not.
  Wording: `isDeadlineQuoteMatch` in evals/golden/deadline.ts. The normalised label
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
- `urgency`: `deriveMessageUrgency` takes
  `Pick<EmailExtraction, "escalationSignals" | "deadlineStated">`, so it accepts a
  golden label as well as a model output. Tested against every labelled case plus
  one hand-written R-13 case (repeated contact with a deadline stays medium) that
  no golden case covers. The golden-case tests passed on the first run by
  construction (R-13 was written from the function); their value is catching later
  drift between code and rule.
- R-09 prefix assignment: `assignIdentifiersByPrefix` in
  src/1-extraction/prefix-assignment.ts. Pipeline code, not called by extractEmail yet (see
  Open experiments). Stufe 1 only: a number in the exact R-09 format goes to the
  list its prefix names; every other number stays in the list the model chose,
  because Stufe 2 and 3 depend on words only the model sees. Nothing is added, removed or merged. "Exact format" means capital `A-` or
  `K-` followed by five digits. This reading was chosen in 3.4; POLICY.md does not
  say whether e.g. "A-5521" carries the prefix. No golden case depends on it; if
  one appears, settle it in POLICY.md.

## Eval harness (Module 3.5)

- evals/providers/extract-email.ts calls extractEmail: the extractor is under test,
  not the prompt in isolation. It reports token usage to promptfoo.
- Test cases come from evals/golden/cases.ts through evals/golden-tests.ts (one per
  case: description = id, vars.email = email, metadata.labels = labels; see Eval
  assertions).
- The prompt template is `'{{email}}'`, a passthrough. With the echo provider, all
  22 emails were checked to arrive unchanged (Nunjucks autoescape is off).
- Separating question for a case without a valid extraction: does it say something
  about the extractor, or only about the environment?
  - Schema failure (`NoObjectGeneratedError`, or `NoOutputGeneratedError` when
    there is no answer text) is a result of the extractor: the provider passes the
    raw text on as output and evals/assertions/schema-valid.ts fails the case. It
    counts as a failed case with every field wrong and is never excluded from the
    accuracy denominator; otherwise a model that breaks on the hardest emails
    scores better, because those cases drop out.
  - Every other error (key, network, rate limit, server) is returned as a promptfoo
    ERROR: not measured, re-run with `--filter-errors-only <eval id>`.
- extract.ts must not catch these two errors and return a fallback object.
  Letting the error propagate, or logging and rethrowing, is fine. Returning a
  default (empty arrays, `other`) is not: it turns a failure into a
  plausible-looking wrong answer.
- extractEmail returns `{ output, usage }` and prints nothing (see Conventions).

## Eval assertions (Module 3.6)

- Labels travel as test metadata (`metadata.labels`, generated from cases.ts at
  load time). promptfoo stores them with every result, so a stored run shows what
  it was graded against. Assertions read `context.test.metadata`;
  `context.metadata` is the provider response's metadata. The provider class gets
  the test case too but reads only the prompt: no label reaches the model.
- evals/assertions/fields.ts: one named export per labelled field, loaded as
  `file://assertions/fields.ts:<field>`, each with `metric: <field>`. schema-valid.ts
  stays, with `metric: schemaValid`. A case passes only if all eight pass.
- Shared wrapper `fieldAssertion`: missing labels throw (ERROR: harness problem);
  an output that is not a valid extraction returns a failed result with reason
  `no valid extraction` in every field, never a throw (a throw removes the case
  from every metric's count). Pinned by evals/assertions/fields.test.ts (25 tests,
  no API).
- A misspelt export name in the config (`fields.ts:intent`) is not caught by tsc;
  every case becomes an ERROR.
- Per-field accuracy = namedScores ÷ namedScoresCount (export JSON) or read in the
  view. Report it only from a run with 0 ERRORs; after an ERROR repeat the whole
  run instead of combining two evals. The same holds for a repeated eval.
- 22 cases: one miss moves a field's accuracy (and the case pass rate) by about
  4.5 points. Quote every number with that.
- Rule coverage: which situations each email exercises, and the situations no
  email has yet: Golden set coverage, `npm run golden:coverage`.
- The urgency check (`urgency` in fields.ts) grades no field of the model's
  answer: it passes the answer through stage 2, `deriveMessageUrgency`
  (R-13), and compares the result with the urgency label, the urgency of
  the message before the ERP lookup. No API call. The rule reads only the
  escalation signals and whether a deadline is stated, and
  message-urgency.test.ts
  checks it on all 22 labels, so the check fails only when
  `escalationSignals` or `deadlineStated` fails too. Today it is the only
  guarded check on E-08's deadline: E-08's `deadlineStated` is 8/10 on the
  wording, while a dropped deadline turns its urgency from medium to low
  (no signal). On E-12 it guards nothing (high from `legal_threat` with or
  without a deadline). To be replaced by a deadline-presence check in
  Module 5 (Deferred design questions, first entry).

## Noise and comparing runs (Module 3.7)

- The unchanged extractor moves by chance: in the ten baseline runs a run's total
  ranged over 145–148 field comparisons and 15–17 fully right emails. Never
  compare single runs; one experiment run inside that range shows nothing.
- An experiment is one eval with `--repeat 10` and 0 ERRORs, compared with the
  baseline per check (one field of one email), from `npm run eval:report` on both
  exports. Ten runs against ten keeps one table for every comparison.
- A change counts when chance alone would produce it less than 1 time in 20
  (Fisher's exact test, one-sided, α = 0.05, 10 runs against 10):
  | Baseline right | Better from | Worse at |
  |---|---|---|
  | 0/10 | 4/10 | – |
  | 1/10 | 6/10 | – |
  | 2/10 | 7/10 | – |
  | 3/10 | 8/10 | – |
  | 4/10 | 9/10 | 0/10 |
  | 5/10 | 10/10 | 0/10 |
  | 6/10 | 10/10 | 1/10 |
  | 7/10 | cannot be shown | 2/10 |
  | 8/10 | cannot be shown | 3/10 |
  | 9/10 | cannot be shown | 4/10 |
  | 10/10 | – | 6/10 |
  "–": no result counts.
- Target checks get a verdict from the table: better, or not shown. Every check
  that was 10/10 in the baseline and is not in the experiment gets its answers
  read; at 6/10 or below it counts as harmed.
- Metric boxes and per-run totals describe; they never decide. A box mixes the
  target with 21 other emails: one email fixed in all ten runs moves it by 10 of
  220, chance moves the intents and deadlineStated boxes by about 3 of 220
  between two ten-run evals.
- Checks at 7/10–9/10 cannot show an improvement with ten runs. Even if the
  changed extractor is right in every run, it takes 20 runs per side at
  7/10, 25 at 8/10 and 50 at 9/10 (Fisher, one-sided, α = 0.05; computed
  04.12.2026, "about 25" before). Their experiments can only show harm.
- Limits: ten runs measure steadiness on these 22 emails, not accuracy on new
  ones. "Right in every run" is not "never wrong": a check that fails 1 time in
  20 comes out 10/10 in about 60% of ten-run evals. With many changing checks,
  about 1 in 20 verdicts can be chance.
- evals/report.ts grades nothing: it counts the pass/fail and the reasons the
  assertions stored. It groups results by description in testIdx order (run k =
  k-th result per case), sorts list answers because the checks ignore order,
  shows requestedAction only as present or null, and refuses evals with ERRORs.
  Its "All runs together" totals equal the metric boxes; checked against the view
  and against the 01.10 numbers (147/154, 16/22). No vitest test: these two checks
  cover the counting, and nothing in the pipeline reads its output.
- Confidence, ten baseline runs: 266 intent reports, 28 not in the label, all
  from E-12, E-16, E-17 and E-18, none above 0.80; all 220 reports at 0.85 or
  higher were in the label. Right intents also sit low: E-17's only intent
  `complaint` 0.60–0.70, E-18's `invoice_question` 0.55–0.75; in 6 of 10 E-18
  runs the wrong `order_status` had the higher confidence. By group: 0.9–1.0
  193/193 in the label, 0.8–0.89 27/31, 0.7–0.79 7/22, 0.6–0.69 10/16,
  0.5–0.59 1/4, below 0.5 none. Only 2–4 emails stand behind each group below
  0.8. The lowest confidence reported was 0.50 (once).

## CI (Module 3.8)

- .github/workflows/ci.yml, one job `checks` on ubuntu-latest, Node 24,
  `timeout-minutes: 10`. Triggers: push to any branch (`branches: ["**"]`, so tag
  pushes start no run), every night at 03:17 UTC on the newest commit of main
  (`schedule`, off the full hour because GitHub delays and may drop scheduled runs
  then), and the "Run workflow" button (`workflow_dispatch`).
- Steps, cheapest first (a failing step skips the rest): `npm ci`, "Eval
  needed?" (pushes only), generated code against contracts/, Prettier,
  `npx tsc --noEmit`, `npm test`, one eval run (`npm run eval -- -o
eval-result.json`, 22 API calls, about 12.5 US cents), upload of
  eval-result.json as an artifact (unzipped, kept 90 days, uploaded before the gate
  so a red run keeps it), `npm run eval:gate -- eval-result.json`.
- The key: repository secret `ANTHROPIC_API_KEY` (a separate Console key,
  github-actions-auftragsklaerung), set as `env:` on the eval step only, so the
  install scripts of `npm ci` never see it. GitHub masks it as `***`. This `env:`
  belongs to the CI workflow's step; the promptfoo config still never gets an `env:`
  block.
- Eval inputs (04.12.2026, Felix's request; Claude's design): on a push,
  the eval, its upload and the gate run only when the push changed an eval
  input; scheduled and manual runs always run them, so the nightly run is
  also the safety net. The free steps run on every push. An eval input is
  a file whose change can move an eval run or the gate's verdict: every
  file under evals/; every file the eval's entry points import, as the
  compiler resolves them (`tsc -p evals/tsconfig.eval-inputs.json
  --listFilesOnly`: 14 files with TypeScript 7.0.2, under a second);
  package.json, package-lock.json, tsconfig.json and ci.yml. Logic in
  evals/eval-inputs.ts, command evals/eval-needed-cli.ts (`git diff
  --name-only --no-renames` between `github.event.before` and the pushed
  commit, so checkout has `fetch-depth: 0`); a base of forty zeros (a new
  branch) or one missing from the clone (a force push) runs the eval.
  Why the compiler, not a path list: the obvious list, evals/ and
  src/1-extraction/, misses src/2-message-urgency/message-urgency.ts, which the eval runs for its
  urgency check, and a hand list goes stale when an import is added.
  Not a workflow-level `paths:` filter: it skips the free steps too.
  A comment-only change to an eval input still runs the eval: telling
  comments from code would need a parser. evals/eval-inputs.test.ts (11
  tests) checks the decision with invented paths, that
  tsconfig.eval-inputs.json lists exactly the files promptfooconfig.yaml
  names plus gate-cli.ts, that the compiler's list reaches
  src/2-message-urgency/message-urgency.ts, and that it holds neither
  src/4-urgency-after-lookup/urgency-after-lookup.ts nor a file in src/3-erp/ (Conventions, "Inside
  src/"; a type import of the ERP contract added to message-urgency.ts,
  once, failed exactly that test). A skipped eval leaves no artifact; the
  step log says why.
- One eval run per push that needs it, never ten: CI asks "did a check break that never broke
  before?", one run answers that. Is the extractor better or worse is still the
  ten-run comparison (Noise and comparing runs), by hand.
- The gate (evals/gate.ts, logic; evals/gate-cli.ts, command): every wrong check
  of the eval run is looked up in evals/baseline/. Right in every baseline run →
  the run is red (exit 1); wrong in some or all baseline runs (the flaky and the
  known failures) → listed, never deciding. Per check, not a count: a count per
  email or per field lets a wobbling email that happens to be right hide a real
  break, and misses one email fixed while another breaks in the same field.
  ERRORs, more than one result per email, or emails/labels that differ from the
  baseline → no verdict (exit 2), never green. evals/gate.test.ts pins the rules
  (7 tests, invented emails E-91/E-92); a mutation (rule line → `if (false)`) made
  the red test fail.
- A red run is a reason to look, not proof (one failure in 11 results lands in the
  new run by chance 1 time in 11). After a push: the change is the first suspect,
  the gate prints `got …, expected …`. After a nightly run with no new commit: run
  `npm run eval -- --repeat 10` (about 1.25 USD) and judge the check with the 3.7
  table (10/10 baseline: harmed at 6/10 or lower).
- evals/README.md (04.12.2026, Felix's request): the folder's tree, which
  checks are guarded and why a 9/10 check can't decide a CI run (Fisher's
  test applied to one run: 1 in 11 for a guarded check, 2 in 11 for a 9/10
  one), and which runs go into evals/baseline/ (green runs never; two files
  after a confirmed false alarm; replaced on adoption or a label change).
  Felix asked for the last part because he kept forgetting it. In the 4.8
  baseline, 8 of 10 runs had a wobbling check of E-08, E-12 or E-17 wrong
  (10 of 10 with E-14), counted from the export.
- evals/baseline/ holds the exports of the current extractor; the gate adds them
  up, whatever the number of runs per file. After a red run on an unchanged
  extractor whose ten-run check shows no harm, add two files in one commit: the
  ten-run export and the red run's own eval-result.json (artifact on the run
  page; rename it, since every run's artifact has that name). The red run is
  the only evidence that the check can fail: a check failing about 1 time in 30
  comes back 10/10 in ten new runs about 70% of the time ((29/30)^10 ≈ 0.71),
  so with the ten-run file alone it would stay guarded (20/20) and the false
  alarm could repeat; with both it is 20/21. Checked with a constructed run
  (E-01 orderNumbers broken; 3.8, repeated 08.10.2026): red against the 3.7
  ten runs alone ("right in 10/10"), green with that run's own export added
  as a second file ("right in 10/11"). Green nightly runs are not added: they
  contain no wrong guarded check, so they change no verdict; they count toward
  the false-alarm tally (Observed numbers (CI)) and stay on GitHub as artifacts
  for 90 days. When an experiment is adopted, its ten-run export replaces the
  folder's content in the same commit. After a label or email change, run the
  baseline again first.
- Notifications (Felix's decision, 3.8): GitHub email for failed runs only, set in
  GitHub → Settings → Notifications → System → Actions ("Email", "Only notify for
  failed workflows"). Scheduled runs notify whoever last changed the cron line.
- Nothing is blocked: commits go straight to main, a red run marks the commit and
  emails. Required status checks on pull requests would block, but add a branch
  and a pull request per step for one person; not set up.
- Repository is public (since November 2026, Module 4.7): GitHub's standard
  runners cost nothing in public repositories; a run takes about 1–2 minutes.
  GitHub disables scheduled runs after 60 days without repository activity;
  re-enable the CI workflow in the Actions tab. Run logs and the eval-result.json
  artifacts are public; neither holds the key (GitHub masks it as `***`, and
  promptfoo writes it into no results file, see Stack facts).
- Changing a prompt on a branch shows the gate at work without touching main
  (step 5 demo, see Observed numbers (CI)). A schema change on such a throwaway
  branch skips rewriting the request body reference; changes that stay never do.

## Ways to use a tool (Module 4.1)

One file per way in 04_module/ (deleted in 4.9; at the tag `module-4`).
Parts 1–4 ask "Where is my order 44821?" with two tools, getOrderStatus and
checkStockLevel (invented data). Every number below is from one run: what can
happen, not how often.

| Way | Who picks the call | Who runs it | Result back to the model | File |
|---|---|---|---|---|
| Code only | code, from fields it already has | code | no | none (today's pipeline) |
| Routing: the model names the call, code acts | model: a `tool_use` block, or a field in the structured answer | code | no | part1, round 1 only (see its comment); experiment-extraction-plus-tool.ts |
| Native tool calling, loop by hand | model | our loop | yes, in a new request with the whole history | part1-loop-by-hand.ts |
| Native tool calling, loop by the SDK | model | the SDK (`execute`, `stopWhen`) | yes | part2-loop-by-sdk.ts |
| Prompt-based tool calling (ReAct-style) | model: an `action` field in structured output, no `tools` | our loop | yes, as a user message | part3-action-field.ts |

- Parts 1 and 2 send the same two requests and give the same answer. The
  difference between the two files is what the SDK's loop takes over: the
  switch over tool names, appending the results, the stop condition. Part 3
  gets the same answer in two requests with no `tools` in either.
- part4-tool-choice.ts, one request per setting: `auto` 655 input tokens,
  getOrderStatus; `required` 775, getOrderStatus; `none` 15, no tool, and the
  model answered as a general chatbot ("retailers"); forced `checkStockLevel`
  784, input `{ orderNumber: 44821 }`. Two short tools cost about 640 input
  tokens per request; one tool on top of the extraction about 460–570.
- The extraction with a getOrderStatus tool, E-06, DEFAULT_SYSTEM and
  src/1-extraction/schema.ts unchanged:
  - no field for the choice (first version of experiment-extraction-plus-tool.ts,
    not committed): the answer was a tool call only, no extraction
    (`NoOutputGeneratedError`).
  - a `nextAction` field added in the experiment file only, its description
    saying the tools are listed only to be named there
    (experiment-extraction-plus-tool.ts): one request, a complete extraction
    plus `nextAction` getOrderStatus "A-44821", no tool call. 2,696 input tokens
    (the extraction alone 1,892–2,004), 172 output (41 thinking).
  - `execute` plus `stopWhen: isStepCount(3)`
    (experiment-extraction-after-lookup.ts; the order record the tool returned names customer
    K-40928): request 1 called getOrderStatus, request 2 returned the
    extraction, and `output` was parsed from it. customerNumbers stayed `[]`
    (label `[]`): the ERP's number did not leak in this run. 2,461 + 2,604
    input, 91 + 98 output tokens, about 1.2 US cents.
- Where the ERP lookup sits was decided in 4.2: see ERP stage.

## ERP stage (Module 4.2)

Business rules: docs/POLICY.md R-14 to R-17 (since v1.4). Decided in 4.2;
built from 4.3 on.

- Pipeline: email text and sender address in. The text goes to the extraction
  stage (one model request, the unchanged extractor); the sender address goes
  to the ERP stage.
  Then urgency: R-13 from the extraction, raised by R-17 from order data.
  Later: reply drafts (6b), approval queue (8).
- The ERP stage is code only. Rules in code pick its lookups from what the
  extractor extracted and from the sender address. No model calls a tool, and
  no ERP answer reaches the extractor, so R-01 holds by construction. A
  workflow in Anthropic's sense (predefined code paths), shaped as prompt
  chaining with a code step between model requests.
- Two ERP functions in Module 4 (mock ERP, 4.3):
  - findCustomerByEmailAddress: every email (R-14). The match ignores case; a
    customer number in the text identifies nobody.
  - findOrderByNumber: every extracted order number when the sender is assigned
    to a customer, whatever the intent (R-15). Five digits with "A-", "a-",
    "A" or "a" in front, or with nothing in front, are looked up as "A-" plus
    the five digits (POLICY.md v1.6); nothing else is looked up.
    Returns status, promised delivery date, shipping date and the owning
    customer; the result is one of the R-16 outcomes. Customer numbers are
    never looked up, so no "K-" is added anywhere.
  - The permission check and the R-16 texts are enforced in code. A refused
    lookup returns only its outcome text, nothing about the order.
- Mock ERP (built in 4.3): a plain `node:http` server in this repo, started as
  its own process, serving one JSON file of invented customers (with contact
  addresses) and orders. The seed holds what the policy cases need (see
  Mock ERP (Module 4.3)). Zod schemas are the contract: the mock validates
  its data with them on load, our client validates every response with
  them. Since 4.5 each side generates its own copy from the ERP's OpenAPI
  document (ERP contract (Module 4.5)). Base URL from `ERP_BASE_URL` in
  .env. Errors: 404 for an unknown order or address, and
  "not reachable"; both map to R-16 outcomes. "Today" for R-17 is passed in,
  never read inside the stage. Not Next.js: Next.js practice comes in Module
  8, where it is the app.
- Taken from Felix's mock backend of an earlier work project, scaled
  down: base URL from env, a seed with problem cases, one contract for mock
  and client (since 4.5 one OpenAPI document, from which each side
  generates its own Zod schemas), deterministic time. Not taken, because nothing in Module 4
  writes data or lets a model call tools: a generated client and generated
  server types (4.5 took the OpenAPI document as the contract's source and
  generates Zod schemas from it, not a client), monorepo, handler registry, stateful database, per-case
  database IDs, management endpoint, tool definitions derived from the spec
  (the last one fits Module 13's MCP server).
- A lookup is built in the module that builds the step consuming its result.
  getCustomerHistory, invoice and document lookups wait for 6b (Deferred design
  questions); checkStockLevel has no consumer (POLICY.md Kontext: the Vertrieb
  makes offers).
- When the model should choose the action instead (a `nextAction` field or
  tool calling): only when no extracted field decides the choice and calling
  every candidate is not acceptable (functions that change data, or a large
  tool set). Not the case in Module 4.
- Rejected in 4.2 (evidence: one run each in 4.1, Ways to use a tool):
  - Routing inside the extraction (`nextAction`, Felix's 4.1 design). It
    restates what `orderNumbers` decides and can contradict it; a field with
    one order forces a guess on E-02 (R-08: extract both); its golden labels
    would need a POLICY.md rule that code can apply directly.
  - Extraction after a lookup in one SDK loop. The extraction is written with
    ERP data in context (R-01; no leak in the one run, rate unmeasured), and an
    ERP error reaches the model mid-loop.
  - A separate step with its own tool loop. A second model answers what the
    extraction already answered.
  - Not used as reasons (Felix, 4.1): API cost, eval baseline stability.
- Sources read for the decision: Anthropic, "Building effective agents"
  (19.12.2024): workflows (in Anthropic's sense) for well-defined tasks, agents
  where the steps can't be fixed in advance. AI SDK docs in
  node_modules/ai/docs/03-agents/: 01-overview.mdx and 03-workflows.mdx
  (routing example: the model classifies, code picks the next step from a
  table).
- Test data. The sender address is email metadata, never extracted, and not
  part of a golden case. Policy cases (pipeline cases until 02.12.2026)
  live in tests/component/policy-acceptance-cases.ts (4.8; in
  evals/golden/ until 4.9, in tests/component/pipeline-cases.ts until
  02.12.2026, in the test's own file until 04.12.2026): golden email ID + a
  copy of its golden labels + invented sender + lookup day + the rules that
  decide the result, one line per rule + expected result under R-13 to
  R-17. The rule lines explain each expected value; Claude worded them on
  04.12.2026. One text serves several cases (E-06 from the order's owner, from
  another customer's contact, from an unknown address). An order number without
  prefix that the customer calls an order (R-09 Stufe 2): E-08 since 4.8
  („Bestellung 52880“, Golden set).
- The expected results are labels, decided by Felix from POLICY.md and the
  seed, never by running the code. Why Felix and not Claude, who wrote the
  code and its unit tests and knew the results (Felix's question, 4.8): an
  expected result from the code's author shares the code's reading of
  POLICY.md, so it catches slips but never a misreading. These cases join
  R-09's labels, the sender, the seed, R-15, R-16 and the lookup day (R-17)
  into one result that no single POLICY example states, and they check the
  module's done-when. Claude's values, entered beforehand, equal Felix's.
  Felix's first reading of "E-06 from an unknown address" looked A-44821 up
  and refused it; R-15 says nothing is looked up, R-14's example didn't
  say so: clarified in POLICY.md v1.10. Claude says why when it asks for
  labels it could fill in itself.
- Why the policy cases run on every change, not only once (04.12.2026,
  Felix's question: the stages after the extraction are deterministic):
  determinism decides test or eval, not who writes the expected values, and
  a misreading is deterministic too. The code's author changes their own
  tests along with the code; the policy cases are the only tests of that
  reading the author doesn't change. Checked once in a scratch copy: R-15
  changed to need the "A" prefix failed three tests in
  src/3-erp/erp-stage.test.ts and "E-08 from the order's customer", while
  tests/component/process-email.test.ts passed (it uses A-10001 only). The
  need comes from two people, the code's author and the owner of POLICY.md,
  not from the author being an AI: with one person, the cases would add
  nothing over that person's own tests (as with R-13, Eval comparison).
  Model-chosen tool calls (Module 13) would need Felix's labels whoever
  writes the code, as the extraction does. The comment above `policyCases`
  says this for the reader.
- Policy test (4.8; the pipeline test until 02.12.2026),
  tests/component/process-email-against-policy-cases.test.ts: each policy
  case runs through processEmail with the case's golden labels in place of
  the model's answer (checked against evals/golden/cases.ts first), the HTTP
  client and the mock ERP with mock-erp/data.json (started on a free port,
  as in tests/integration/erp-client.test.ts). No API call. It compares the
  urgency of the message (since 04.12.2026), the sender's customer, each
  order number as looked up with its outcome kind, and the urgency after the
  lookup; any problem the client reports fails the case. A failure is never
  the model's: the code and the expected result read POLICY.md differently,
  the seed lacks a customer or order record, or a golden label changed and the case still
  shows the old one.
  Cases: E-06 ×3 (the done-when and R-14), E-08 (R-15 adds "A-" to „52880“),
  E-16 (R-17, cancellation before shipping). Not cases: E-07 and E-21 (their
  labels hold no order number; the model's wrong numbers are the extraction
  eval's), the promised day itself (src/4-urgency-after-lookup/urgency-after-lookup.test.ts), an
  unreachable ERP
  (tests/integration/erp-client.test.ts, src/3-erp/erp-stage.test.ts).
  One test per case through vitest's `test.for(policyCases)("$name", …)`; a
  case whose expected result is null returns `skip(…)` (the `return` lets
  TypeScript narrow `expected`; checked with vitest 5.0.1, 02.12.2026).
- Policy test and tests/component/process-email.test.ts run the same
  pipeline and ask different things (02.12.2026, Felix's question): the
  latter uses invented customer and order records and a fake ERP, and its expected values come
  from the code's author, so it checks which stage's result goes where; the
  policy test uses golden emails, the seed over HTTP and Felix's labels, so
  it checks the code's reading of POLICY.md. Its urgency after the lookup
  stays: E-16 is the only check of R-17's cancellation raise with Felix's
  values.
- File names (04.12.2026, Felix's request): by the convention that
  `<name>.test.ts` tests `<name>.ts`, policy-cases.test.ts read as a test of
  the cases themselves, and before it pipeline-cases.test.ts next to
  pipeline-cases.ts as cases that process-email.test.ts uses. Now the test
  file names what it runs (processEmail against the policy cases), and the
  cases file, policy-acceptance-cases.ts, says what the cases are:
  acceptance cases in the usual sense, where the owner of a requirement
  decides what is accepted. policy-cases-decided-by-felix.ts, the name for
  a few hours on 04.12.2026, was dropped: a company names the role, not the
  person, and documents the owner in .github/CODEOWNERS (Goal). The
  CODEOWNERS entry enforces nothing here (no pull requests); it is kept for
  the practice.
- Why it isn't called an end-to-end test (4.8, Felix's question; sources:
  martinfowler.com/testing, Clemson's "Testing Strategies in a Microservice
  Architecture", Richardson's "Microservices Patterns" ch. 10): an end-to-end
  (broad-stack) test runs most of the system, entered where its user enters,
  through the UI (Selenium, Playwright) or the API. This one starts at
  processEmail and replaces the model with the labels and the ERP with the
  mock: a component test in Clemson's and Richardson's levels (one service, its
  dependencies stubbed). The integration test in their sense is the client
  against the mock (tests/integration/erp-client.test.ts). Named after what it
  checks (the code against POLICY.md as Felix reads it; named after what it
  runs, "pipeline test", until 02.12.2026), not its level: to a frontend reader "component test" means a UI
  component, and Module 8 adds a UI. Its folder, tests/component/, names the
  level (4.9). Eval writing also uses "end-to-end" for grading a whole pipeline
  (Anthropic's RAG cookbook prints "Evaluating End-to-End"); here the word
  names only the test level, and the other sense is "an eval of the whole
  pipeline" (4.8). An end-to-end test needs a place where an email arrives and
  a surface where the clerk sees the result; neither exists before Module 8's
  approval queue. Closest today: `npm run process:golden-email` (4.7), the real
  model and the mock ERP as its own process, from the command line; it checks
  nothing.
- Why a test and not the planned "end-to-end eval" (4.8, Felix's objection,
  checked in the code): after the extraction stage only code runs, and the
  extraction eval grades every field the ERP stage reads (orderNumbers,
  intents, escalationSignals and deadlineStated through urgency) at least as
  strictly as the stage reads it. An eval of the whole pipeline would find
  no model error the extraction eval misses, except behind a check that is
  wrong in every baseline run (Deferred design questions). An eval of the
  whole pipeline belongs where uncertain steps follow the first: the reply
  drafts (Module 6b), model-chosen tool calls (Module 13).

## Mock ERP (Module 4.3)

Stands in for the company's ERP. Built in 4.3; our ERP client calls it from
4.5 on. Every fact below was checked in a scratch copy (Node 24.21.0, zod
4.5.4) or on Felix's Mac.

- mock-erp/README.md (04.12.2026, Felix's request): how the mock is
  built, from contracts/erp-api.json through the generated schemas,
  data-schema.ts and data.json to server.ts and main.ts, with the check
  for each step and the seed's customers and what needs them.
- Files (as of 4.5): mock-erp/generated/erp-api.ts (the contract, the
  mock's own copy generated from contracts/erp-api.json; see ERP contract
  (Module 4.5)); mock-erp/data-schema.ts (the seed file's rules: the contract plus
  lower-case addresses and nothing twice; 9 tests in data-schema.test.ts,
  moved from src/erp-contract.test.ts in 4.5); mock-erp/data.json (the
  seed); mock-erp/data.test.ts (the seed against data-schema.ts, so
  `npm test` and CI catch a broken seed without starting the server);
  mock-erp/server.test.ts (the mock's answers against the contract, 4.5); mock-erp/server.ts (`createMockErp(data)`, routes only, so tests can
  start it with data of their own); mock-erp/main.ts (`npm run erp`: checks
  data.json, refuses to start on a violation with exit code 1, listens on
  127.0.0.1:4100).
- Endpoints, read-only:
  - `GET /customers?email=<address>` → 200 the customer; 404 `no customer with
    this contact address`; 400 `query parameter email is required`.
  - `GET /orders/<orderNumber>` → 200 the order; 404 `no order with this
    number`.
  - Anything else → 404 `no such endpoint`. The different 404 texts let the
    client tell a missing customer or order record from a wrong base URL. Since 4.5 the
    OpenAPI document allows exactly one text per documented 404, so the
    client reads them through the generated Zod schemas.
  One customer record or 404, not a list: the contract allows at most one customer per
  address.
- No business rule in the mock: it answers like an ERP to our service
  account. The address match is exact (lowercasing the sender is R-14, our
  code), "A-" is never added (R-15, our code), and every order goes to every
  caller (R-16, our code). Those rules are in src/3-erp/erp-stage.ts (ERP stage
  rules (Module 4.4)).
- Contract, Felix's decisions (4.3, by committing the recommendation): three
  order statuses, `in_progress` / `shipped` / `delivered` (POLICY.md's
  in Bearbeitung / versandt / geliefert; storniert and teilgeliefert have no
  rule that uses them); `promisedDeliveryDate` may be null (R-17: "einen
  zugesagten Liefertermin hat"); an address belongs to at most one customer
  (POLICY.md v1.5, Bekannte Lücken).
- Contract, method (4.3): one order shape per status (discriminated union: in
  progress has `shippedOn: null`, shipped and delivered have a date); dates
  `YYYY-MM-DD`; addresses in lower case; numbers in R-09's format; no
  customer number, address or order number twice; a field only where a rule
  uses it (no names, no order items). Changed in 4.5: the OpenAPI document
  describes one flat order (status and shippedOn are not tied), and lower
  case and "nothing twice" are rules of the seed file only
  (mock-erp/data-schema.ts).
- Seed: K-51320 (einkauf@ and l.vogt@kessler-fluidtechnik.example) owns
  A-44821 (in progress, promised 2026-11-06) and A-44100 (delivered, shipped
  2026-10-07). K-58047 (bestellung@wendt-maschinenbau.example) has no
  orders. Reasons: E-06 names both orders (A-44821 asked about and not yet
  shipped; A-44100 delivered, background under R-08, so the label leaves it
  out). Done-when: E-06 from a Kessler address → A-44821's status; from
  Wendt's → „Kein Auftrag mit dieser Nummer für diesen Kunden.“ The promise
  date serves R-17 both ways, depending on the lookup date passed in (a
  lookup on 2026-11-05 or on the promised day 2026-11-06: not overdue; on
  2026-11-07 or later: overdue, POLICY.md v1.9). An unknown
  sender is by definition not in the file.
- Seed for 4.8's policy cases: K-58316
  (purchasing@halvorsen-hydraulics.example) owns A-52140 (in progress,
  promised 2026-12-03), for E-16; K-63370 (einkauf@moorfeld-armaturen.example)
  owns A-52880 (in progress, promised 2026-12-10), for E-08. The order
  numbers come from the emails' texts. The customer numbers are invented, not
  E-16's „K-90233“ or E-08's „66017“: the pipeline never reads a customer
  number from the text (R-14), and 66017 is quoted in POLICY.md. Both
  promises lie after the cases' lookup day, 2026-11-19, so only the
  cancellation can raise the urgency (R-17).
- What the seed covers: the client (4.5), the entry point (4.7) and the
  policy cases (tests/component/policy-acceptance-cases.ts, 4.8). The R-14 to R-17
  situations are tested with in-memory fakes in vitest (4.4, 4.6).
- Mock data and the golden set: a customer or order record must not change when a golden
  label changes. Order numbers from an email's text are allowed (the company's
  orders exist whatever we label); customer or order records derived from labels are not. No
  sender address is built from a signature, and POLICY.md's example customers
  are not reused. Names and numbers were checked against golden texts,
  labels, POLICY.md and tests.
- Zod 4.5.4: `z.iso.date()` rejects "23.10.2026" and "2026-02-30";
  `z.email()` accepts ASCII only, so `.lowercase()` (no A–Z) covers every
  address it accepts; a missing key fails `.nullable()`; parsed customer and order records come
  back in the schema's field order (`promisedDeliveryDate` before `status`).
- node:http (Node 24.21.0): `res.writeHead()` then `res.end(body)` sent
  `Transfer-Encoding: chunked`; `res.statusCode` + `res.setHeader()` +
  `res.end(body)` sent `Content-Length`. A second `listen` on a taken port
  throws EADDRINUSE (errno -48 on macOS, -98 on Linux). curl against a closed
  port exits with code 7 and prints no status. In zsh, a URL with `?` must be
  quoted (plain zsh: "no matches found").

## ERP stage rules (Module 4.4)

POLICY.md R-14 to R-16 (v1.7) in src/3-erp/erp-stage.ts, tested in
src/3-erp/erp-stage.test.ts (24 tests, invented customer and order records: K-20001 with
einkauf@/m.weber@alpha.example, K-20002 with bestellung@beta.example,
A-10001 to A-10003). No API call, no server.

- Pure functions:
  - `normaliseEmailAddress`: R-14, the address in lower case (the ERP
    stores lower case and compares exactly). Expects the bare address;
    taking it out of a "Name <address>" header belongs to ingestion
    (Module 7).
  - `normaliseOrderNumber`: R-15 (v1.6). `/^([Aa]-?)?\d{5}$/` becomes "A-"
    plus the five digits, anything else `null` (= invalid, never sent to
    the ERP). "A 10001", "A--10001", "K-20001" are invalid. Limit: five
    bare digits are looked up whether R-09 Stufe 2 or Stufe 3; E-07's
    "78432" (extracted in 10/10 baseline runs) becomes a lookup of A-78432,
    E-21's "K-62418" (10/10) is invalid.
  - `revealOrderOnlyToOwner(senderCustomerNumber, orderSearchResult)`:
    R-16. Another customer's order and a missing one give the same `refused`.
- Types: `ErpAnswer<T>` = found (erpRecord) / not_found / unreachable, a value,
  not an exception. `OrderOutcome` = order / refused / invalid /
  unreachable; only `order` carries data, the whole contract `Order`.
  `ErpStageResult` = unknown_sender / unreachable (R-14, v1.7: ERP down at
  the sender lookup; nothing looked up) / assigned (customerNumber plus one
  `{ extractedOrderNumber, outcome }` per extracted number, in the order
  the extraction listed them, the number as extracted).
- `runErpStage(input, erp)`: sender first; for unknown_sender and
  unreachable nothing else is asked. Order lookups run concurrently
  (`Promise.all`), the results keep the order the extraction listed them;
  one unreachable lookup doesn't affect the others; the same number
  extracted twice is looked up twice (nothing merged). The input has no
  customer numbers, so they can't assign the sender (R-14).
- The ERP is passed in (`Erp` interface, two functions). `ERP_BASE_URL`
  (4.5) picks which server the HTTP client talks to; the parameter picks
  HTTP client or in-memory fake. Rejected: a module-level client imported
  by the stage (the earlier work project's style), because unit tests
  would then need `vi.mock` or the mock server, and test-only behaviour
  lands in the mock or in
  production code (an "is this the mock?" check on the URL, which drifts
  when deployments change). The AI SDK works the same way:
  `generateText({ model })`, with test doubles in `ai/test`.
- The fake ERP lives in src/3-erp/erp-stage.test.ts: exact matching like the mock,
  no business rule, notes every lookup in `calls`, and fails for every
  address or order number in its `unreachable` list.
- Outcome texts: the code holds kinds (`refused`, …); the German texts
  are one table, `outcomeTexts` in src/scripts/utils/outcome-texts.ts (4.7), for entry
  points and later the approval queue. Its keys (`OutcomeWithText`) are
  every kind except `assigned` and `order`; `unreachable` is one key for
  the sender lookup (R-14) and an order lookup (R-16), which share the
  text. tsc refuses the table when a kind has no text.
  src/scripts/utils/outcome-texts.test.ts (4 tests) checks that each text occurs in
  docs/POLICY.md inside „…“, every run of spaces and line breaks read as
  one space (the unknown-sender text is wrapped across two lines). A
  boolean with a message, not `toContain`, which prints all of POLICY.md
  (about 40 KB) on failure. Mutations, once in a scratch copy: a full stop
  removed failed 1 test; without the whitespace rule the unknown-sender
  text failed; a deleted entry failed tsc (TS2741).
- Felix's decisions (POLICY.md, by committing the recommendation): v1.6
  R-15, lower-case prefix or missing hyphen is looked up, a space stays
  invalid; v1.7 R-14, ERP unreachable at the sender lookup returns
  „Auftragsbestand nicht erreichbar.“ (not „keinem Kunden zugeordnet“).
- Renamed by Felix on 26.10.2026 (no behaviour change): decideOrderOutcome
  → revealOrderOnlyToOwner, ErpAnswer's `record` → `erpRecord`,
  OrderLookup's `recorded` → `extractedOrderNumber`, erpDataSchema and
  ErpData → mockErpDataSchema and MockErpData. Commits and handovers
  before that date use the old names. Renamed on 17.11.2026: the Erp
  interface's getOrderStatus → findOrderByNumber (it returns the whole
  order, not only its status; the 4.1 tools in 04_module/, now deleted,
  kept the old name, since they returned a status only), and in src/3-erp/erp-stage.ts
  `sender` → `senderSearchResult` and `answer` → `orderSearchResult`
  (an ErpAnswer may hold no customer or order record), runErpStage's input `orderNumbers` →
  `extractedOrderNumbers` (the email's form, before R-15 adds "A-"), and
  revealOrderOnlyToOwner's `askingCustomerNumber` → `senderCustomerNumber`.

## ERP contract (Module 4.5)

The ERP team owns the contract. Its source is their OpenAPI document,
contracts/erp-api.json (OpenAPI 3.1, invented in the style springdoc-openapi
generates; version 1.1.0). Checked in a scratch copy with Node 24.21.0,
TypeScript 7.0.2, zod 4.5.4, orval 8.44.0.

- Chain: contracts/erp-api.json → orval (orval.config.ts, `npm run
  erp:generate`) → src/3-erp/generated/erp-api.ts (Zod schemas, orval's names:
  operationId plus status code, e.g. GetOrder200Response) →
  src/3-erp/erp-contract.ts (our names: customerSchema, orderSchema,
  customerNotFoundSchema, orderNotFoundSchema, missingEmailSchema; types
  Customer, Order). In src/, only erp-contract.ts knows orval's names.
- The mock's side: the same document → a second orval target →
  mock-erp/generated/erp-api.ts, identical to src/3-erp/generated/erp-api.ts.
  mock-erp/ uses orval's names directly (no rename file: it needs only
  the schemas for its seed and its server test). Two copies on purpose: in
  production the ERP team generates its side on its own; neither side
  imports the other's code.
- What becomes a check: `pattern` (.regex), `format: date` (z.iso.date()),
  `format: email`, `enum`, `type: ["string", "null"]` (.nullable()),
  `required`. What doesn't: `description` (.describe() text only),
  `example`, `servers`, `tags`, `summary` (a JSDoc line).
- Each documented 404 has its own schema whose `error` allows exactly one
  text (CustomerNotFoundResponse, OrderNotFoundResponse), so the generated
  404 schemas tell a missing customer or order record from any other 404 (wrong base URL,
  another server's error page).
- Generator: orval, chosen in 4.5 after testing the candidates against
  TypeScript 7.0.2 and zod 4.5.4 (@hey-api/openapi-ts crashes on TypeScript 7,
  openapi-typescript refuses its peer range, openapi-zod-client writes Zod 3,
  typed-openapi disables type checking on its output, kubb needs more setup).
  The switch to hey-api, once it supports TypeScript 7, is a TODO in
  orval.config.ts.
- Checks: mock-erp/server.test.ts (every documented answer of the mock
  against the generated schemas; one case per request in `answerCases`,
  and since 04.12.2026 a test that reads contracts/erp-api.json and fails
  when the document lists an answer no case checks, or a case checks one
  it no longer lists: the cases are written by hand, so a new answer
  went untested before. Mutations, once in a scratch copy: a 500 added
  to the document, a case removed, a request that doesn't fit its path
  template; each failed exactly one test); CI step "Generated code matches
  contracts/" (regenerates and fails on any difference in src/3-erp/generated/
  or mock-erp/generated/).

When the ERP team sends a new version of the document:

1. Replace contracts/erp-api.json with it as a whole; never edit it by
   hand. Its `info.version` names the version.
2. `npm run erp:generate`, then `git diff src/3-erp/generated/`: that diff is the
   change in Zod terms. Read it before anything else. mock-erp/generated/
   shows the same diff.
3. `npx tsc --noEmit`. A renamed operation or status code changes orval's
   names: fix the imports in src/3-erp/erp-contract.ts (our side) and in
   mock-erp/data-schema.ts and mock-erp/server.test.ts (the mock's side). A
   renamed or removed field then shows up in the code that uses Customer or
   Order.
4. Decide what the diff means beyond compiling. A new field is ignored until
   a step uses it. A new enum value (e.g. an order status) or a field that
   may now be null can need a rule: if it changes what the clerk sees, it is
   a POLICY.md question for Felix before any code.
5. `npm test`. A failing mock-erp/server.test.ts means the mock no longer
   answers as the document says: fix mock-erp/server.ts; if its last
   test fails, the document lists an answer no case checks (or drops one
   a case still checks): add or remove the case in `answerCases`, and the
   answer in server.ts. A failing mock-erp/data.test.ts means the seed has to follow: fix
   mock-erp/data.json. A failing tests/integration/erp-client.test.ts means
   the client's reading of the answers changed.
6. Commit the document, both generated files and every fix together, so
   one commit is one contract version. CI then runs the generation check.

## ERP client (Module 4.5)

src/3-erp/erp-client.ts implements `Erp` over HTTP against the paths of
contracts/erp-api.json; src/scripts/utils/config.ts gives it the base URL. Every fact
below was checked in a scratch copy (Node 24.21.0, zod 4.5.4) or on
Felix's Mac.

- `createErpClient({ baseUrl, reportProblem, timeoutMilliseconds })`. An
  entry point builds it: `loadConfig()` (src/scripts/utils/config.ts, the only place that
  reads environment variables), then `baseUrl: config.erpBaseUrl`. Pipeline
  code gets the client passed in (4.4) and never imports config.ts, so unit
  tests and CI need no .env.
- Answers: 200 whose body passes the generated schema → `found`; 404 whose
  body passes the operation's not-found schema (one allowed text) →
  `not_found`; everything else → `unreachable` (POLICY.md v1.8: an answer
  that is not in the agreed form counts as „nicht erreichbar“).
- Every `unreachable` first calls `reportProblem` with an `ErpProblem`:
  kind, request ("GET <url>"), status (null without an answer), detail.
  | kind | when | detail |
  |---|---|---|
  | no_connection | fetch fails: nothing listening, unknown host | network code and message, e.g. `ECONNREFUSED: connect ECONNREFUSED 127.0.0.1:4100` |
  | timeout | no complete answer in time, headers or body | `no complete answer within <n> ms` |
  | unexpected_status | not 200 or 404 (500, 503, 401, …) | `status <n>` |
  | not_json | the body is not JSON | `content type <type>` |
  | breaks_contract | a 200 or 404 that fails its schema | Zod's issues, `field: message`; for a 404 plus "is ERP_BASE_URL right?" |
  `describeErpProblem` turns one into a line for a log;
  src/scripts/process-golden-email.ts prints it on stderr.
- Why a function and not a field in `ErpAnswer` (4.5, Claude's call; in
  4.4 Felix had been told "the client returns the details"): in the
  answer, the details would have to travel through `runErpStage`, whose
  result goes to the clerk. Through `reportProblem` they never enter it,
  and runErpStage and its tests stay unchanged. The client prints nothing;
  the entry point decides where problems go.
- Never the ERP's body in a problem: it holds customer data.
  `response.json()` on an HTML page fails with a SyntaxError that quotes
  the body ("Unexpected token '<', "<html>…" is not valid JSON"), so
  not_json reports the content type only. Zod 4.5.4's messages name the
  field and the expectation, not the value received (tested with a date
  "02.11.2026": `promisedDeliveryDate: Invalid ISO date`). The request line
  of a customer lookup does hold the sender address in its query; where
  such lines may be stored is Module 9's decision.
- Timeout: `fetch(url, { signal: AbortSignal.timeout(n) })`, default 5000 ms
  (the mock answers in milliseconds; an ERP that needs seconds is in
  trouble, and the email waits). The signal also ends a body that stops
  halfway: the test gets status 200 and kind timeout. Retries are Module 7.
- Node 24.21.0 fetch: nothing listening → TypeError "fetch failed" whose
  `cause` has code ECONNREFUSED; unknown host → cause code ENOTFOUND; the
  timeout → DOMException named "TimeoutError", during headers and during
  the body.
- The address goes through `URLSearchParams` ("email" is the ERP's name
  for the parameter): unencoded, "+" arrives as a space and the customer
  is not found.
- Tests: tests/integration/erp-client.test.ts, 16. Six documented answers
  against the mock ERP started on a free port (port 0), each also asserting
  that no problem was reported. Ten failures: a closed port; eight against a
  server in the test file that misbehaves on purpose (never in the mock, which
  answers only as the document says), the last of them through runErpStage,
  whose outcome carries no details; a wrong base URL against the mock with the
  exact log lines. A server with requests that never get an answer needs
  `closeAllConnections()` before `close()`, or close waits for them.
- Config (src/scripts/utils/config.ts, 5 tests): `parseConfig(env)` returns `valid` with
  the config or `invalid` with Zod's problems as text; `loadConfig()`
  prints them and exits with code 1. ERP_BASE_URL must be an http(s) URL
  (`z.url({ protocol: /^https?$/ })`; "localhost:4100" is a valid URL with
  the scheme "localhost:", so the protocol rule is what refuses it); a
  trailing slash is removed. dotenv never overrides a variable already set
  in the shell, so `ERP_BASE_URL=… npx tsx …` wins over .env.

## Urgency after the lookup (Module 4.6)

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

## Pipeline (Module 4.7)

src/process-email.ts, tested in tests/component/process-email.test.ts (5
tests, a fake extractor and a fake ERP; invented customer and order records as in
src/3-erp/erp-stage.test.ts). No API call, no server. The tests check the
joining, which result goes where; the rules are tested next to their
functions.

- `processEmail({ emailText, senderEmailAddress, lookupDate },
  { extractEmail, erp })` returns a `ProcessedEmail`: `extraction`,
  `extractionUsage` (the request's tokens), `messageUrgency` (from
  escalation signals and a stated deadline, R-13), `erpStageResult` (the
  customer found by the sender address, R-14, and the outcome of each
  extracted order number, R-15 and R-16) and `urgencyAfterLookup` (raised
  by an overdue promise or a cancellation before shipping, R-17). Both
  urgencies are kept: the urgency of the message alone stays valid next
  to the raised one (R-17).
- The extractor and the ERP are passed in, the way runErpStage gets
  its Erp (ERP stage rules (Module 4.4)). `ExtractEmail` is the shape of
  extractEmail (email text in, `{ output, usage }` out); an entry point
  passes extractEmail itself, tests pass a fake, so they need no API key.
  src/1-extraction/extract.ts is unchanged.
- What is passed in and what is imported (04.12.2026, Felix's question:
  why is runErpStage imported while extractEmail is passed in?). Passed
  in is what a test must replace: what reaches outside the process (the
  model request, the ERP over HTTP) and the clock (the lookup day). The
  rules are imported (runErpStage, deriveMessageUrgency,
  deriveUrgencyAfterLookup), so every test of processEmail runs them. A
  passed-in runErpStage would let a test fake away who the sender is,
  which numbers are looked up and what may be shown (R-14 to R-16), the
  very rules the policy test checks. So the seam lies inside the ERP
  stage (rules | HTTP) but around the whole extraction stage: extractEmail
  holds no code that acts without the model, and its prompt matters only
  to the model, whose answer a test fixes. What a fake extractor skips is
  the schema check on that answer (`Output.object`): a test can hand
  processEmail an extraction the schema would refuse (a confidence of
  1.4). Not done: import extractEmail and pass in the model (an AI SDK
  `LanguageModel`; in tests a mock model from `ai/test`, which 7.0.93
  exports). Both stages would then have the same seam, but extractEmail
  would take a model object instead of an ID, the promptfoo provider and
  process-golden-email.ts would change, the fakes would answer with JSON
  text instead of an object, and the request body reference would be
  written again, all for one schema check. Reconsider in Module 6b, when the
  reply drafts bring a second model request.
- The four stages one after the other: the extraction stage, urgency of the
  message, the ERP stage, urgency after the lookup (Claude's call, 4.7). The
  order lookups need the extracted numbers; only the sender lookup could run
  during the model request. Not done: it would save milliseconds of ERP time
  next to seconds of model time, needs runErpStage split in two, and would ask
  the ERP about emails whose extraction then fails.
- A failed extraction stops the pipeline: extractEmail's error comes
  through unchanged (NoObjectGeneratedError, NoOutputGeneratedError, or
  a network or key error) and no ERP lookup runs. POLICY.md puts the
  Abgleich after the Bewertung, and the urgency after the lookup starts
  from the urgency of the message (R-17). Never a
  fallback extraction (Eval harness). What the clerk sees for such an
  email is decided with Module 7's retries and dead letters, as a
  POLICY.md question for Felix; until then only an entry point sees the
  error.
- Mutations, each made once in a scratch copy, each failed exactly one
  test: customer numbers added to the order numbers; the urgency of the
  message returned as the urgency after the lookup; a fixed lookup day instead
  of the one passed in; a fallback extraction on failure.
- Entry point src/scripts/process-golden-email.ts (4.7 part 3): a golden case ID
  and a bare sender address as arguments (the golden set has no senders;
  entry points may import evals/golden/). It builds the ERP client from
  `loadConfig()`, takes today in Germany as the lookup day and passes
  extractEmail and the client to processEmail. Output, numbered in the
  order the pipeline runs: 1. the extraction with its tokens; 2. the
  urgency of the message; 3. the ERP lookup (the customer number or its
  text, then one line per extracted order number: the ERP's fields, or
  the text from outcomeTexts); 4. the urgency after the lookup, with a
  line saying whether the lookup left it unchanged or raised it (from …
  to …). ERP problems go to stderr, before all of it.
- Behaviour, checked in a scratch copy against the mock ERP with a
  stand-in for Anthropic's API (ANTHROPIC_BASE_URL pointed at a local
  server answering a fixed extraction; no model involved): missing or
  extra arguments, or an unknown ID, print the usage or the known IDs and
  exit 1. A schema-breaking answer is not caught: Node prints the
  NoObjectGeneratedError (about 170 lines: Zod's issues, then `text`, the
  raw answer) and exits 1. With the mock stopped the model request still
  runs, then the sender lookup reports no_connection on stderr and the
  ERP lookup shows „Auftragsbestand nicht erreichbar.“ (exit 0).

## Open experiments

Each changes one thing and is judged per check against the current baseline
(Noise and comparing runs): the 4.8 ten runs (from 25.11.2026; the 3.7 ten
runs before) until an experiment is adopted, then that experiment's ten runs
(CI, evals/baseline/). The target's result in the 3.7 baseline is given as
right/10; where the 4.8 baseline differs, Observed numbers (4.8) says so. Module 5 of the roadmap runs three of
them, in this order: Prefix assignment, Unnamed numbers, Reason vs. request.
The others wait for the larger golden set (Module 6 onward).

- Sender premise: remove the claim in DEFAULT_SYSTEM that all senders are
  customers. Target: E-19 (all checks 10/10): only harm can be shown.
- Field rename: `requestedAction` → `requestStated`. Target: E-14
  (requestedAction 0/10).
- Null example: the `requestedAction` description gives "pure venting" as its
  null example; E-14 is a calm factual complaint. Replace the example. Target:
  E-14 (0/10). Run separately from the rename.
- Injection line: run with and without the embedded-instruction rule in
  DEFAULT_SYSTEM. Target: E-17 (intents 8/10, `other` instead of `complaint` 2×):
  only harm can be shown.
- Confidence threshold: move the 0.5 cut from schema prose into code. Checked
  in 3.7 on the stored baseline answers (no API): no cut-off separates right from
  wrong intents. Dropping intents below 0.6 gives 197 of 220 intents right
  (baseline 195, within noise); from 0.65 on, answers are left with no intent at
  all (R-04), from 0.8 on every E-17 and E-18 answer. Not run; reconsider when the
  golden set has more emails with wrong intents.
- Prompt language: German DEFAULT_SYSTEM against the English one. Whole set.
- Prefix assignment: run `assignIdentifiersByPrefix` on the model's numbers inside
  extractEmail. Target: E-21 (orderNumbers and customerNumbers 0/10). It can only
  fix Stufe 1 errors.
- Reason vs. request (R-04): say in the `intents` description that a fact which
  only explains another request is not an intent of its own. Targets: E-16
  (adds complaint; intents 0/10, also adds `other` in 3), E-18 (adds order_status;
  0/10).
- Unnamed numbers (R-09 Stufe 3): say in the number descriptions that a number the
  customer does not call an order or customer number is extracted into neither list.
  Target: E-07 (orderNumbers 0/10).
- Deadline extent: say in the `deadlineStated` description to quote the time
  together with the word that introduces it ("bis", "spätestens"). Target: E-12
  (deadlineStated 4/10, "30.04." 6×; counts from 9/10). E-08 (8/10, "Freitag" 2×)
  can only show harm.

## Deferred design questions

- A check wrong in every baseline run guards nothing (4.8, when the planned
  "end-to-end eval" became the policy test). E-16's intents check is wrong in
  all ten runs because the model adds `complaint`, although `cancellation`
  is always there. If a change made the model drop `cancellation`, the check
  would stay wrong and the gate green, and nothing else would notice; R-17's
  raise for a cancellation is outside the golden set. E-18 is the mirror
  case: its intents check is 0/10 (`order_status` added), so a change that
  adds `cancellation` would go unnoticed too. A wobbling check hides a break
  the same way: E-12's `deadlineStated` is 7/10 on the wording and its
  urgency is high from `legal_threat` either way, so a dropped deadline on
  E-12 is unguarded; only the ten-run comparison would see it. Module 5's
  reason-vs-request experiment targets E-16's and E-18's added intents.
- Finer checks, the fix for the entry above: a coarser check compares less
  detail than the answer holds, so it wobbles less and is guarded more
  often, but misses what it can't tell apart (EXPLANATIONS.md, "coarse
  check, finer check"). Two, both planned as the first step of Module 5,
  "Finer checks", before the three experiments (Claude's proposal, Felix's
  OK, 02.12.2026; until then: "with the larger golden set, Module 6
  onward"):
  - Deadline presence. The `deadlineStated` check splits into
    `deadlinePresent` (is there a deadline?) and `deadlineWording`;
    `deadlinePresent` replaces the urgency check (Claude Code's proposal,
    4.8). Felix raised the urgency check again on 01.12.2026, reversing the
    30.11. decision to keep it: in the 220 stored 4.8 baseline answers,
    presence is right 10/10 on all 22 emails, E-08 and E-12 included, and
    `escalationSignals` 220/220. `deriveMessageUrgency` reads only those
    two, so the urgency check guards nothing extra once presence is
    checked. The rule stays tested by message-urgency.test.ts. The names
    are eval checks; the answer's field stays `deadlineStated`.
  - One intents check per intent, so that "is `cancellation` right?" is a
    check of its own (E-16, E-18).
  Graded on the 220 stored baseline answers, not a new run: the gate reads
  the pass/fail results stored with each answer (evals/gate.ts), so the
  step grades the stored answers with the new checks, and only the checks
  change, not the answers (no fresh noise, no API cost).
- ESLint for code quality (4.9; Felix asked that it be documented): planned for
  Module 8, when React brings the hook rules. typescript-eslint with typed
  rules (for example `no-floating-promises`: a missing `await`, and the
  pipeline is async throughout), eslint-plugin-react-hooks, and
  eslint-config-prettier, which switches off every ESLint rule that could
  contradict Prettier; formatting stays with Prettier (Conventions). A CI
  step next to the formatting check. Not planned: commitlint and husky (the
  commit style here isn't Conventional Commits, and nothing breaks without
  them).
- Node 26 and Temporal: Node 26.0.0 (05.05.2026) enables `Temporal` by
  default; Node 26 became LTS on 28.10.2026 (26.13.0); Node 24 has been in
  maintenance since 20.10.2026, end of life 30.04.2028 (checked 02.12.2026:
  nodejs.org release post for 26.0.0, release coverage for the LTS dates).
  With Node 26, toCalendarDateInGermany (src/scripts/utils/calendar-date.ts) could use
  `Temporal.Instant.fromEpochMilliseconds(instant.getTime())
  .toZonedDateTimeISO("Europe/Berlin").toPlainDate().toString()`, and the
  entry point `Temporal.Now.plainDateISO("Europe/Berlin").toString()`;
  not tried yet. Switching means Node 26 in .github/workflows/ci.yml, on
  Felix's Mac and in README.md's requirements, its own commit.

- The ERP client before a real ERP: a timeout per deployment if a real ERP
  needs more than 5 s (then a second variable in config.ts, with its
  reason); retries with backoff for `unreachable` (Module 7); where
  problem lines are stored and for how long, since a customer lookup's
  line holds the sender address (Module 9).
- apps/ and packages/ at the top, as in the monorepo of Felix's earlier
  work project (Felix's proposal in 4.5; deferred to Module 8 on Claude's
  recommendation). Target
  layout once the Next.js approval queue exists: apps/web/ (Module 8),
  apps/erp-mock/ (today's mock-erp/), packages/pipeline/ (today's src/,
  its folders unchanged; whether src/scripts/ stays in the package
  or becomes scripts of an app is decided then), contracts/ and evals/
  stay at the top. Why not now: src/ is imported by
  evals/, tests/ and later the web app, so in that layout it is a
  package, not an app (moving it to apps/ now means moving it again in
  Module 8); with one package.json and one tsconfig, apps/ would only name
  folders, not keep them apart as that project's workspaces do; and today there
  is one app of ours. Taken already in 4.5: each side generates its own
  code from contracts/ (mock-erp/generated/). Whether to add workspaces is
  decided with the move. 16 files outside src/ reference it (imports,
  scripts, orval.config.ts, CI, .prettierignore, the promptfoo provider),
  plus CLAUDE.md, README.md and docs/EXPLANATIONS.md (counted 04.12.2026,
  after src/'s folders).

- `other` used as a hedge (E-16, E-17): sharpen prose, remove the enum value,
  or require a justification field. After 3.6. Seen in 3.7: E-16 adds `other` in 3
  of 10 runs; E-17 answers `other` instead of `complaint` in 2 of 10.
- Confidence as a review mark in the approval queue (Module 8): in the 3.7
  baseline every intent reported at 0.85 or higher was right and all 28 wrong ones
  were at 0.80 or lower, but 18 right reports (E-17, E-18) were below 0.85 too.
  The 0.85 line was read off the same data, so on new emails it is too
  optimistic. Whether the queue shows such a mark is Felix's decision there.
- Split "does this belong in the queue" from "what does the customer want"
  into two fields. After 3.6.
- Scheduled eval run: built in 3.8 (CI). Why: the push gate only answers "did my
  change break the known cases?". It cannot catch provider-side changes without a
  code change: an alias repointed to a new model, or infrastructure bugs behind a
  pinned model ID (precedent: Anthropic's Aug–Sep 2025 incident degraded API output
  without a model version change). Related check: all model IDs are pinned; no
  Gemini `-latest` or `-preview` IDs, and no pre-4.6 dateless Claude aliases such as
  `claude-sonnet-4-5`. From the 4.6 generation onward the dateless ID is the fixed
  snapshot.
- Gate false alarms (3.8): a check right in 10/10 can still fail now and then; the
  nightly runs measure how often. If more than one false alarm a month: confirm
  before turning red (re-run the failing email a few times inside the CI workflow, red
  only if the check fails again). Not a tolerance such as "164 of 165": it would
  miss every single-check break.
- Wobbling checks in CI (3.8): the 5 flaky checks are never judged in CI. Option:
  run only the wobbling emails ten times per push (about 17 cents) and judge them
  with the 3.7 table; catches large drops only. Reconsider when the golden set
  grows and the flaky group gets bigger.
- Workload identity federation for the CI key (3.8): short-lived tokens instead of
  a stored key. Needs our own token exchange, because the AI SDK does not do it
  (Stack facts). Module 12 (secrets management).
- `npm audit` findings in dev dependencies (3.8): 15 in promptfoo's tree, none
  reachable from our inputs. Module 9 (production concerns), together with a
  promptfoo upgrade as its own commit.
- Golden set size: 22 cases in Module 3. Expand when statistical resolution
  is needed (Module 6 onward), not before. 3.7: calibration and any confidence
  threshold need more emails with wrong intents; only four exist.
- Lookups for reply drafts (6b), each with the extraction field it needs, a
  POLICY.md rule for extracting it, labels for the existing emails and a
  ten-run eval: getCustomerHistory (order questions and complaints without a
  valid order number, e.g. E-14); an invoice lookup (needs an invoice-number
  field: E-04 and E-22 name only an invoice, E-12 and E-18 also an order); a
  document lookup (needs a field for the requested document, e.g. E-15). Build
  one only if it teaches something the Module 4 lookups don't. POLICY.md
  Bekannte Lücken (since v1.4) documents the business side.
- Reply drafting is Module 6b (added to the roadmap in 3.1 as Module 5b). The
  LLM-as-judge eval for drafts and the reply-language decision go with it.
- Do `requestedAction` and `customerNumbers` earn their place in the approval
  queue UI? Module 8. `customerNumbers` has no pipeline consumer: the ERP
  stage never takes it (R-14). A possible consumer is a hint for the clerk
  when the sender is unknown (R-14's third example), display only. Removing
  the field may push K- numbers into `orderNumbers` (E-21 already does so in
  10/10 baseline runs), so it needs a ten-run eval.
- POLICY.md's examples are taken from the golden-set emails. So POLICY.md, or
  any excerpt of it, must never be put into the prompt: the eval would then
  measure how well the model repeats examples it was shown, not how it handles
  new emails. If the policy is ever to be used as prompt material, the golden
  set needs fresh emails first.

## Golden set (Module 3.3)

- 22 cases in evals/golden/cases.ts, labelled from docs/POLICY.md alone.
- Second annotator: Gemini in AI Studio (model gemini-pro-latest, which
  pointed to gemini-3.1-pro-preview at the time; thinking level high), fresh
  session, given only POLICY.md (v1.2), LABELLING.md and the email texts.
  Agreement with the human annotator before reconciliation: 96.1% (148/154
  field comparisons); intents 19/22, requestedAction 21/22 (compared present
  vs null), orderNumbers 21/22, customerNumbers 21/22, escalationSignals,
  deadlineStated and urgency 22/22. After reconciliation it is 100% by
  construction and says nothing.
- The second annotator's material, byte for byte as downloaded:
  docs/second-annotator-3.3-prompt.md (the prompt, with the 22 email texts;
  POLICY.md and LABELLING.md were attached as files) and
  docs/second-annotator-3.3-answer.json (Gemini's answer, saved by AI Studio
  as "ai_studio_code (1).txt"). Checked 08.10.2026: the 22 texts are
  identical to evals/golden/cases.ts (E-08's differs since 25.11.2026), and the answer agrees with today's labels
  in 154/154 field comparisons (requestedAction present vs null), because all
  six differences below were resolved toward its reading. Documentation only:
  nothing reads them, and they never become prompt material (golden texts
  and answers; see Deferred design questions, POLICY.md's examples). When
  the step repeats (when the golden set grows, Module 6 onward), reuse this
  prompt with the golden set of that time, so the new agreement number
  compares with this one.
- The six fields that differed, each resolved by Felix in 3.3 toward the second
  annotator's reading:
  - decided by POLICY.md word for word: E-04 orderNumbers (an invoice number is
    not an order number, R-09), E-08 customerNumbers (the unprefixed "Kundennummer
    66017" is extracted as written, R-09 Stufe 2), E-11 requestedAction ("Können
    Sie mir dazu bitte Auskunft geben?" is a request, R-06);
  - judgment calls: E-02 intents → complaint (first label other), E-17 intents →
    complaint (first label other; Reklamation includes demanding an Erstattung),
    E-16 intents → cancellation only (first label also document_request; led to
    POLICY v1.3, which now decides it word for word).
    A model miss on the first three is a model error; on a judgment call it may be
    a blur case, where the policy leaves room.
- Every difference was resolved against POLICY.md. One of them (E-16) led
  to a policy clarification (v1.3). v1.2, the Kaufanfrage rename, came
  earlier, from reviewing LABELLING.md.
- The second annotator marked E-12 as uncertain: the demanded Gutschrift
  reads like Reklamation, but Reklamation excludes complaints about an
  invoice. Both annotators labelled `invoice_question`. Likely blur case in
  3.6. 3.7: the model added `complaint` in 3 of 10 runs.
- Expected baseline failures, written down before the first run on this
  set so that 3.6 can tell expected from surprising ones.
  Seen in earlier runs: E-14 invents a requestedAction (label: null);
  E-16 and E-17 add `other` as a hedge.
  Possible under the policy, not yet seen: E-16 adds `complaint` or
  `document_request` and E-18 adds `order_status` (labels: one intent each;
  R-04, POLICY v1.3); E-07 puts the bare 78432 into an array (label: both
  empty, R-09 step 3); E-21 puts K-62418 into orderNumbers because the
  customer calls it "Bestellnummer" (label: customerNumbers, R-09 step 1).
- Seen in the first runs (29.09 and the 01.10 baseline), documented after the
  predictions above and without changing them:
  - In both runs: E-14 invents a requestedAction; E-16 adds `complaint`; E-18
    adds `order_status`; E-07 puts 78432 into orderNumbers; E-21 puts K-62418
    into orderNumbers instead of customerNumbers.
  - Not seen in either run: `other` as a hedge (E-16, E-17); a wrong intent in
    E-12.
  - 01.10 only: E-12 returns no order number (label A-48120).
  - 29.09 only: E-08 quotes "Freitag", E-12 "30.04." (labels "bis Freitag", "bis
    zum 30.04." per LABELLING.md); the containment rule counts both as wrong.
  - The texts of E-07, E-14, E-16 and E-18 appear as examples in POLICY.md,
    E-21's wording nearly so. The model never sees POLICY.md; it fails where a
    policy rule is not stated in the prompt.
  - Blur: of the six fields disputed in 3.3, only E-16 `intents` is missed, and
    POLICY v1.3 (R-04's example) now decides it word for word. No miss is a blur
    case.
- E-08's text changed on 25.11.2026 (4.8): „Bestellung A-52880“ → „Bestellung
  52880“, so an order number without prefix that the customer calls an order
  (R-09 Stufe 2) has an email; the alternative, a new E-23, was dropped
  (Golden set coverage). `textChanges` in cases.ts documents the change; the ID
  stays. Relabelled by Felix against v1.9: orderNumbers „52880“, every other
  label as before. Documentation before that date describes the old text: the 3.3
  second annotator, the 3.7 ten runs, CI runs until then.
- Seen in the 3.7 ten runs (eval-6y4), documented after the predictions above:
  - Wrong in all ten: E-07 orderNumbers `["78432"]`; E-14 requestedAction
    invented; E-16 intents (adds `complaint`; also `other` in 3); E-18 intents
    (adds `order_status`); E-21 K-62418 in orderNumbers, customerNumbers empty.
  - Changed between runs: E-08 deadlineStated 8/10 ("Freitag" 2×); E-12 intents
    7/10 (adds `complaint` 3×); E-12 orderNumbers 8/10 (`[]` 2×); E-12
    deadlineStated 4/10 ("30.04." 6×); E-17 intents 8/10 (`other` instead of
    `complaint` 2×).
  - First seen in 3.7: `other` as a hedge (E-16, E-17) and a wrong intent in E-12,
    both not seen in the first runs.
  - Of the six fields disputed in 3.3, E-16 and E-17 intents are missed (E-17 is
    one of the judgment calls); E-02, E-04, E-08 and E-11 were right in all ten
    runs. E-12, which the second annotator marked uncertain, adds `complaint`.

## Golden set coverage

- How the set is built (Felix's idea in Module 2): one email exercises
  several rules, and one rule is exercised by several emails, each in a
  different situation.
- Each case lists the situations it was built for (`exercises` in
  evals/golden/cases.ts), taken from evals/golden/situations.ts: every
  situation of POLICY.md's Begriffe and R-01 to R-13 that a golden email can
  carry, in POLICY.md's order. A situation says what the email contains,
  never its label, so `exercises` does not give the labeller the answer. The
  second annotator gets the texts only, never `exercises`.
- A misspelt situation fails tsc (the case type allows only the listed
  texts) and the golden set's validation. evals/golden/situations.test.ts
  checks that each situation names a rule that is a heading in POLICY.md and
  that the list follows POLICY.md's order.
- `npm run golden:coverage` (no API): the situations without an email, each
  situation with its emails, each email with its situations, and the intents
  and urgency the labels give. Situations without an email are candidates
  for the larger golden set (Module 6 onward).
- A situation no email has goes into an existing email first. An email can
  carry it when the change leaves no situation without an email (E-08 gave
  up "a number with prefix, named to match", which 11 other emails keep),
  touches no number or phrase that POLICY.md quotes as an example
  (POLICY.md's examples come from the golden emails), and the email is not
  E-06 (the done-when email). Only when no email can is a new one written,
  and the commit says why. A changed text keeps its ID and gets an entry in
  `textChanges` (date and change); it rechecks every label of its case and
  sets policyVersion to the current version (cases.ts header; LABELLING.md,
  `policyVersion`).
- A rule change in POLICY.md updates situations.ts and the cases'
  `exercises` in the same commit; a change to R-13 to R-17 also rechecks
  the policy cases' rule lines and expected results (ERP stage, Test data).
- Outside the coverage: the wording of requestedAction is compared present
  vs null only, so an invented detail inside a stated action passes. R-14 to
  R-17 decide the ERP stage, which no golden-set check reaches; they are
  tested in src/3-erp/erp-stage.test.ts, src/4-urgency-after-lookup/urgency-after-lookup.test.ts,
  tests/component/process-email.test.ts and
  tests/component/process-email-against-policy-cases.test.ts (ERP stage).