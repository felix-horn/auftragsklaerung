---
paths:
  - "evals/**"
---

# Evals

The eval, its checks, the golden set's code, the report and the CI gate.
Moved from CLAUDE.md on 04.12.2026.

Read before changing:

- how an answer is compared with a label: docs/decisions/eval-comparison.md
- the provider and failed extractions: docs/decisions/eval-harness.md
- the checks: docs/decisions/eval-assertions.md
- comparing runs, experiments and the table from Fisher's exact test:
  docs/decisions/noise-and-comparing-runs.md
- CI, the gate, the baseline and eval inputs: docs/decisions/ci.md
- the golden set: docs/decisions/golden-set.md and the Claude Code rule
  .claude/rules/golden-set.md
- what is planned: docs/backlog.md
- for people: evals/README.md

## Conventions

- evals/ is sorted by role, not by order (14.12.2026,
  docs/decisions/src-layout.md, Inside evals/): golden/ (the golden set), eval/ (the
  eval: everything promptfoo loads), baseline/ (the exports the gate
  reads), archive/ (exports that left baseline/; the gate never reads
  them), report/ (each check over the runs of one eval), gate/ (the
  verdict on one eval run), eval-needed/ (does a push need the eval?),
  scripts/ (what npm run starts). evals/ is the area, eval/ the
  measurement (docs/GLOSSARY.md, eval and evals (the area)). When each part
  runs is in evals/README.md, for each of its two uses. A new file goes into the folder
  of its role.
- The golden set lives in evals/golden/ (cases.ts, case-schema.ts,
  policy-situations.ts; moved from src/golden/ in 4.5) and is never called by the
  pipeline. Tests and entry points may import it (message-urgency.test.ts,
  process-golden-email.ts).
- The code that compares model output with golden labels lives in
  evals/eval/assertions/helpers/ (compare.ts, deadline.ts; in golden/
  until 11.12.2026). evals/eval/assertions/field-checks.ts only
  applies those helpers per field for promptfoo.
- Everything promptfoo loads lives in evals/eval/ (config,
  extraction-stage-provider.ts, assertions/, golden-tests.ts, which loads
  golden/); nothing in
  src/ imports promptfoo. Paths in promptfooconfig.yaml are relative to that
  folder.
- evals/scripts/ holds what `npm run` starts, as src/scripts/ does: one file
  per npm script, named after it with `:` as `-` (eval:gate → eval-gate.ts),
  no utils/. A script reads files, refuses what it can't use and prints; its
  logic is a module in one of the folders above with a test next to it
  (gate/gate.ts, report/report.ts, eval-needed/eval-needed.ts;
  the golden scripts use golden/).
- promptfooconfig.yaml is the only list of checks (5.1). The gate and the
  report take the check names from the stored results; eval/assertions/field-checks.test.ts
  reads the config and runs every check as it is wired there. A change to a
  check needs a new ten-run baseline in the same commit (evals/README.md).

## Stack facts — verified, do not re-derive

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
  the working directory, not the config's folder, evals/eval/). Use `--filter-errors-only <eval id>`.
- promptfoo's response cache only applies to its built-in model providers. The
  custom provider calls the extraction stage directly, so its answers are never cached:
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
  evals/scripts/eval-report.ts and evals/scripts/eval-gate.ts read both.
  Checked in 3.8.
- An assertion's `config:` in the YAML reaches a javascript assertion as
  `context.config` (field-checks.ts, intent).
- promptfoo 0.123.0 reads `PROMPTFOO_FAILED_TEST_EXIT_CODE` (default 100): the exit
  code when the pass rate is below `PROMPTFOO_PASS_RATE_THRESHOLD`. CI sets it to 0,
  so wrong emails and ERRORs no longer fail the eval step; a broken config still
  does. On GitHub (`GITHUB_ACTIONS` set) promptfoo prints `::notice::` progress
  lines, which GitHub shows as annotations.

## Commands

- `npm run eval -- --repeat 10 -o <file>.json` — every case ten times in one
  eval (220 API calls, about 1.25 US dollars, about 3 minutes), written to one
  file. The baseline and every experiment run this way (see Noise and comparing
  runs). A new baseline: `-o evals/baseline/eval-<step>-repeat10.json`, never
  an existing name; the exports it replaces move to evals/archive/ (git mv)
  in the same commit. Anything else: `-o eval-repeat10.json` in the repo root,
  which git ignores (`/eval-*.json`); the gate counts every file in
  evals/baseline/.
- `npm run eval:report -- <export.json>` — evals/scripts/eval-report.ts over an exported eval:
  checks not right in every run, totals per run and over all runs, intent
  confidences next to the labels. No API call; refuses an eval with ERRORs.
- `npm run eval:summaries -- <export.json> <email id>` — evals/scripts/eval-summaries.ts:
  each run's answer, output tokens and thinking summary for one email, or why
  there is none. No API call. Read it before a diagnosis run; a summary
  proves nothing (docs/decisions/eval-harness.md, Thinking summaries).
- `npm run eval:gate -- <export.json>` — the CI gate (see CI) on one eval run:
  red if a check is wrong that was right in every run in
  evals/baseline/ (all exports there added up). No API call. Exit
  code 0 green, 1 red, 2 no verdict.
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
