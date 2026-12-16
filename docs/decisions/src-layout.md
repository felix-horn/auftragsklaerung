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
    compiler's list went from 17 files to 14.
    evals/eval-needed/eval-needed.test.ts fails if stage 4 or a file in
    src/3-erp/ comes back into it. (Since 5.1 the eval no longer runs
    stage 2, and the list has 13 files; the test keeps every file of
    stages 2 to 4 out.) The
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
    next to its file. The eval's root file for the gate moved with it
    (tsconfig.eval-inputs.json).
  - Inside evals/ (14.12.2026; Felix's questions, Claude's
    recommendations, Felix's OK; the layouts before it are under
    Rejected): folders by role, no numbers. golden/ (the golden set),
    eval/ (everything promptfoo loads: promptfooconfig.yaml,
    golden-tests.ts, extract-email-provider.ts (extraction-stage-provider.ts
    since 5.2), assertions/), baseline/,
    report/ (report.ts), gate/ (gate.ts), eval-needed/ (eval-needed.ts
    and tsconfig.eval-root-files.json), scripts/; archive/ since
    16.12.2026 (ci.md). Each folder but baseline/, archive/ and scripts/
    holds the code of one group of npm scripts.
    evals/README.md shows when each part runs, for each of the eval's two
    uses.
    - Why folders: the top level of evals/ mixed files of different roles
      with nothing to tell them apart; Felix found the subfolders
      confusing while reading evals/ file by file.
    - Why no numbers: numbers in folder names promise one order that
      everything passes through. In src/ that holds: every email passes
      stages 1 to 4 in order. In evals/ the eval has two uses with two
      orders. CI runs eval-needed/, then eval/, then gate/; making the
      baseline skips eval-needed/ and runs eval/ and report/, and its
      export, in baseline/, has to exist before CI can reach a verdict. A
      folder layout shows one order; evals/ has two. The same numbers
      would mean "every email, in this order" in src/ and "CI's order,
      sometimes" in evals/. Felix found that confusing once eval and gate
      were told apart (GLOSSARY.md, evals (the area)).
    - eval/ (Felix's question): the folder holds the eval, and its name
      is the glossary's term for it. evals/ is the area, eval/ the
      measurement; evals/README.md opens with these two meanings, so the
      one letter between the names is the definition, not a trap.
      Felix's condition: no term the industry doesn't use. Both meanings
      are common usage ("evals" for the practice; promptfoo's own
      `promptfoo eval` and eval IDs for one measurement). Naming by
      concept is also how src/ works: 3-erp/ is named after the ERP, not
      after orval, the tool that generates its schemas.
    - gate/ and eval-needed/ (Felix's question for gate/, Claude's
      recommendation for eval-needed/): a folder says what a thing is,
      not where it runs. The gate is a thing of its own (GLOSSARY.md,
      gate), and developers run it too, on a CI run's export.
      eval-needed.ts isn't the gate, so it got a folder named after its
      npm script and its CI step "Eval needed?".
    - compare.ts and deadline.ts moved from golden/ to
      eval/assertions/helpers/ (decided 11.12.2026): only field-checks.ts
      imports them, so they belong to the checks, not to the golden set's
      data (Felix asked why they sat in golden/; the reason was 4.5
      history, when the golden set and its comparison moved from
      src/golden/ together). They stay files of their own, not part of
      field-checks.ts: their tests call the rules directly, without a
      promptfoo context.
    - Scripts stay in scripts/, not in the folders of their logic
      (Claude's recommendation, Felix's OK): gate.ts next to eval-gate.ts
      would not say by name which is the logic and which the command,
      golden/ would mix data with commands, and src/scripts/ is the same
      rule.
    - Three renames:
      - providers/extract-email.ts → eval/extract-email-provider.ts, next
        to golden-tests.ts (Felix's question, Claude's recommendation,
        Felix's OK): the folder dated from Module 3 with no record of
        why, and held one file with no second planned (every experiment
        in docs/backlog.md changes the extractor in src/ and runs through
        the same provider). The full name, because GLOSSARY.md has two
        kinds of provider. Since 5.2 extraction-stage-provider.ts: it runs
        the extraction stage (see Pipeline).
      - eval-inputs.ts → eval-needed/eval-needed.ts, its test too
        (Felix's question, Claude's recommendation, Felix's OK): named
        after the question it answers, as the npm script eval:needed, the
        CI step "Eval needed?" and scripts/eval-needed.ts are. "Eval
        inputs" reads at first glance as what goes into the eval, the
        golden emails. The term "eval input" stays (GLOSSARY.md);
        renaming it would touch about 55 places.
      - tsconfig.eval-inputs.json →
        eval-needed/tsconfig.eval-root-files.json (Claude's call on a
        point of a Claude Code review, at Felix's request; "Felix's call"
        here until 14.12.2026 was a slip), named after what it lists: the eval's root
        files, the files the TypeScript compiler starts from (`rootNames`
        in its API). Not "entry points": an entry point is a file that is
        started, calls pipeline code and decides what to show, and most of
        these files don't (GLOSSARY.md, root file, and Changed terms).
    - No new baseline: the gate and the report match checks by metric
      name, which the move leaves unchanged, and the gate doesn't compare
      paths. The baseline's stored config still gives the paths of its
      run (file://providers/extract-email.ts,
      file://assertions/fields.ts).
    - Rejected:
      - One folder per phase, numbered in CI's order, as src/ numbers its
        stages: 1-eval-needed/ (eval-inputs.ts,
        tsconfig.eval-inputs.json), 2-eval-run/ (everything promptfoo
        loads), 3-results/ (report.ts, gate.ts, baseline/), with golden/
        and scripts/ unnumbered (11.12.2026, Felix's call; Claude had
        first recommended a promptfoo/ folder only). Chosen then because
        a promptfoo/ folder alone would have made only the one boundary
        the rules already drew visible, numbers only make sense when
        every phase has a folder, and the same convention in src/ and
        evals/ is one thing to learn, not two. Its cost looked small:
        before, during and after the run is a fixed order, so no phase
        gets inserted between two others. It saw part of the problem,
        "the order is CI's" (locally the eval runs without step 1, and
        the report, not the gate, usually reads the result), and accepted
        it for one convention in src/ and evals/. Dropped for the reason
        under "Why no numbers".
      - promptfoo/ for eval/ (13.12.2026): every file in it is written
        for promptfoo, and evals/eval/ sits one letter from its parent.
        The first reason stays as eval/'s rule ("everything promptfoo
        loads", .claude/rules/evals.md); the second fell away with the
        README's opening.
      - ci/ for gate.ts and eval-needed.ts (13.12.2026): a name for where
        they run, against the rule that a folder says what a thing is.
      - The phase folders without their numbers (eval-needed/, eval-run/,
        results/). results/ would still hold the baseline, the output of
        one use and the input of the other, and "run" was the word just
        taken out of the phase names: "the run" could mean a CI run, an
        eval run or the baseline's ten. Of the three, eval-needed/ stays,
        as the folder of its role.
      - provider.ts for extract-email-provider.ts: GLOSSARY.md has two
        kinds of provider.
      - tsconfig.eval-entry-points.json (13.12.2026) for
        tsconfig.eval-root-files.json: see the rename above.
    - The numbered layout and the names of 13.12.2026 were never
      committed.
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
