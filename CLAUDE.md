# CLAUDE.md

## Goal

Felix uses this project to learn how AI engineering is done in a company,
for Felix's next job (04.12.2026, Felix's decision). So every decision is made
as it would be in a corporate codebase with a team, other teams and an owner
for each part, not as is cheapest for one person working alone: names,
ownership, code comments, documentation, tests, CI, security and review
practice as a company would have them. When the realistic way costs extra
work here, take it and say what it buys in a team. This goal outranks the
reasons in older entries in docs/decisions/ that rest on "one person works on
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
  .github/CODEOWNERS. docs/decisions/ and commit messages still document who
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
- Extraction stage: src/1-extraction/extraction-stage.ts
  (`runExtractionStage`): the extractor, src/1-extraction/extract.ts
  (`extractEmail`, one model request), then the rules code decides: its
  numbers sorted by prefix (prefix-assignment.ts, R-09 Stufe 1), no requested
  action for Werbung (R-07). Its answer is the extraction, which
  src/2-message-urgency/message-urgency.ts (`deriveMessageUrgency`, R-13)
  reads. Entry points: the promptfoo
  provider (`npm run eval`, all 42 golden emails) and
  src/scripts/process-golden-email.ts (one, through the whole pipeline).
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
- Where these files sit inside src/: src/README.md; why there:
  docs/decisions/src-layout.md.

## Where things are

This file holds what every session needs. The rest moved out of it on
04.12.2026, wording unchanged:

- .claude/rules/: Claude Code rules, each for one part of the repo. Claude
  Code loads a rule when it reads or edits a file that the rule's `paths:`
  names: typescript.md (every .ts file), extraction.md, evals.md,
  golden-set.md, erp.md, pipeline.md, ci-and-dependencies.md.
- docs/decisions/: one file per area: what was decided, why, and what was
  rejected, in the order it happened. Read the area's file before you
  change a decision there; the Claude Code rule of the area names it.
- docs/measurements.md: every measured number (tokens, cost, eval runs, CI
  runs).
- docs/success-criteria.md: when the system is good enough: errors never
  acceptable, target, limits for cost and time. Never changed to fit a result.
- docs/eval-driven-development.md: the steps for specifying, building,
  measuring and fixing the extractor; from Module 5.5 on, work follows them.
- docs/backlog.md: Open experiments (Module 5.5 takes most into one rewrite
  of the prompt) and Deferred design questions.
- README.md in src/, tests/, evals/, mock-erp/ and docs/: each folder's map.
  docs/GLOSSARY.md: the terms. docs/EXPLANATIONS.md: one-minute answers to
  why questions (see Conventions, Documentation).

Older text names sections of this file ("see ERP stage", "CLAUDE.md, Eval
harness"). Such a section is now the file in docs/decisions/ named after it
(ERP stage → erp-stage.md, Urgency after the lookup →
urgency-after-the-lookup.md), with these exceptions: Observed numbers →
docs/measurements.md; Open experiments and Deferred design questions →
docs/backlog.md; Golden set coverage → .claude/rules/golden-set.md;
Conventions, "Inside src/" → docs/decisions/src-layout.md; Stack facts, Tool
calling → docs/decisions/ways-to-use-a-tool.md; the other Stack facts,
Conventions and Commands → this file or the Claude Code rule of their area.

## Conventions

- Terms: every word has one meaning in this project (4.9, Felix's request).
  docs/GLOSSARY.md defines them (pipeline,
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
- Urgency is derived in code (`deriveMessageUrgency` in src/2-message-urgency/message-urgency.ts
  and, after the ERP lookup, `deriveUrgencyAfterLookup` in
  src/4-urgency-after-lookup/urgency-after-lookup.ts), never asked of the model.
- The extractor extracts facts from the email. A decision that a fixed rule
  can make from the email's form or from extracted facts is made in code,
  never asked of the model, however often the model gets it right: urgency,
  which list a prefixed number belongs in (R-09 Stufe 1), no requested action
  for Werbung (R-07), and which ERP lookups run (see ERP stage). Each decision
  of stage 1: docs/decisions/pipeline.md, Code or model. If a decision needs
  something the extraction doesn't contain, add a fact field, not a field that
  names the action.
- Golden eval labels derive from docs/POLICY.md (Module 3), never from the system
  prompt. Rewording a prompt must not be able to move a label.
- Business rules live in docs/POLICY.md. A change that would move a golden label
  is a policy change: amend POLICY.md first, with a version bump, then the
  implementation. Never the reverse.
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
- Pipeline functions return data and print nothing. Entry points decide what to
  show: process-golden-email.ts prints, the promptfoo provider reports to promptfoo.
- README.md is the repository's public front page (since 4.7). Its numbers come
  from docs/measurements.md and its Status table follows the roadmap. When a commit changes
  a number README.md quotes, a module's status or a command it lists, update
  README.md in the same commit.
- Documentation: each kind of text has one home, and the others link to it
  instead of repeating it (04.12.2026, Felix's question, Claude's call). A
  top-level folder with more than one file has a README.md: what is in it
  and how to work with it; a commit that adds, moves or deletes a file
  there keeps it true. Not .claude/ (every .md file in .claude/rules/ is a
  Claude Code rule, a README.md there too), .github/, .vscode/ or
  contracts/. Why something is built a certain way: in full in
  docs/decisions/, in one minute in docs/EXPLANATIONS.md. What a word
  means: docs/GLOSSARY.md.
- Teaching scripts and practice files live in a folder of their own only
  while their step lasts and are deleted when it ends; the module's tag
  keeps them (Felix's rule: leftover practice files next to the real code
  confused him). 04_module/ (the 4.1 scripts, the 4.3 node:http example, the
  4.5 OpenAPI and orval practice, try-erp-client.ts) was deleted in 4.9:
  `git show module-4:04_module/<file>`. The 4.1 scripts called the API
  directly, with no fake switch (Felix's decision, 4.1: easier to read is
  worth the occasional cent).

## Commands

- `npm test` — runs every \*.test.ts file once (vitest); no API calls
- `npm run format` — Prettier formats every file it covers (see Conventions);
  `npm run format:check` only reports, as CI does; no API calls
- `npx tsc --noEmit` — type check; the only one
- `npm run golden:check` — validates the golden set and reports how many cases are labelled
- `npm run golden:coverage` — which golden emails exercise each situation of evals/golden/situations.ts, and the situations no email has yet (no API)
- `npm run eval` — promptfoo runs the 42 test cases through extractEmail (42 API
  calls, about 25 US cents, estimated until the next baseline). Pass options after `--`: `--filter-first-n 1`,
  `--filter-pattern 'E-1[45]'`, `--filter-errors-only <eval id>`. Exits with code
  100 (silently) when any case fails.
- `npm run process:golden-email -- <test case id> <sender address>`,
  e.g. `-- E-06 einkauf@kessler-fluidtechnik.example`: one golden email
  through processEmail (see Pipeline (Module 4.7)) against ERP_BASE_URL
  (start `npm run erp` first), lookup day today in Germany. One API call,
  about half a US cent. Problems for developers go to stderr; with
  `ERP_BASE_URL=http://127.0.0.1:4100/api` in front: a wrong base URL; with
  the mock stopped: no connection.
