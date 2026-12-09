# Inside src/

Moved from CLAUDE.md on 04.12.2026, wording unchanged: the convention
"Inside src/" and, from "What this is", the script deleted that day. A
section named in the text is another file in this folder; CLAUDE.md, "Where
things are", lists the exceptions.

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
    fails if stage 4 or a file in src/3-erp/ comes back into it. (Since
    5.1 the eval no longer runs stage 2, and the list has 13 files; the
    test keeps every file of stages 2 to 4 out.) The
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
    "entry point" keeps its meaning (GLOSSARY.md).
  - evals/scripts/ (09.12.2026, Felix's call after a Claude Code review):
    the same rule for evals/. What `npm run` starts, each file named after
    its npm script with `:` as `-` (eval:gate → eval-gate.ts), as
    src/scripts/process-golden-email.ts already was. Moved: gate-cli.ts,
    eval-needed-cli.ts, golden/check.ts, golden/coverage.ts, and the
    command-line half of report.ts, whose counting stayed in evals/report.ts
    with a test of its own. No utils/: the scripts' logic is in the modules
    of evals/ (gate.ts, report.ts, eval-inputs.ts, golden/), each tested
    next to its file. The eval's entry point for the gate moved with it
    (tsconfig.eval-inputs.json).
  - src/scripts/utils/: the files only the scripts use, which are
    imported, not started (config.ts, calendar-date.ts, outcome-texts.ts).
    `utils` is the common name for such a folder (Felix's call, Claude's
    recommendation); `lib/` was the other candidate, but it pairs with a
    `bin/` next to it.
  src/README.md shows the tree (EXPLANATIONS.md entry 10 pointed to it
  until 04.12.2026).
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

## The deleted script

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
