# evals/

"Eval" has two meanings here, both defined in `docs/GLOSSARY.md`:

| | What it means | Where you see it |
|---|---|---|
| **evals**, the area | everything that measures the extraction stage or judges the measurements: the golden set, the eval with its checks, the report, and the CI gate with its baseline | the folder `evals/`; the Claude Code rule `evals.md` |
| **the eval**, the measurement | promptfoo sends the 22 golden emails through the extraction stage and marks every check ✓ or ✗. It costs money, and the answers vary from run to run. | `npm run eval`, the only npm script of `evals/` that calls the model; the `eval:` prefix of the scripts that work with an eval; the folder `eval/`; the CI step "Eval (one run, real API)" |

Both meanings are common usage, not ours: "evals" names the whole practice, and "an eval" is one measurement, as in promptfoo's own `promptfoo eval` command and its eval IDs. Here "an eval" or "the eval" on its own always means the measurement. The `eval:` prefix follows the usual npm pattern of a main script and the scripts that work with it, as `format` and `format:check`: `eval:report` reports on an eval, `eval:gate` judges one, and `eval:needed` says whether one is needed. None of them calls the model. The gate belongs to the area but not to the eval. It runs after the eval, as the next step of the same CI job. It calls no model, gives the same verdict for the same file, and only decides which of the eval's ✗ count.

A **check** is one assertion on one email, such as E-16 `intents.cancellation`. Each email gets 16: `schemaValid`; one per intent type (`intents.order_status` … `intents.other`: is this type reported exactly when the label has it?); `requestedAction` (is there an action at all?), `orderNumbers`, `customerNumbers`, `escalationSignals` and `deadlineStated`; `requestedActionCount` (as many actions as the label?); and `deadlinePresent` (is there a deadline at all?). So an eval run has 22 × 16 = 352 checks. A **field check** is every check but `schemaValid`, which has no label: 15 per email, 330 per eval run. Until 24.12.2026 there was no `requestedActionCount`: 330 checks, 308 of them field checks, in the examples and numbers below that are older.

**Evals and tests.** The pipeline (`src/process-email.ts`) has four stages, and only the first one asks a model:

| Stage | What it does | Same input, same output? | Checked by |
|---|---|---|---|
| 1, extraction (`src/1-extraction/`) | the model reads the email and returns its facts; code applies the rules that need no reading (R-09 Stufe 1, R-07) | no: the model answers differently each time | evals, here; the rules also tests |
| 2, urgency of the message | a rule in code | yes | tests |
| 3, ERP stage | rules in code, and the ERP over HTTP | yes, for the same ERP answers | tests |
| 4, urgency after the lookup | a rule in code | yes | tests |

A test runs code once and expects one exact result. A wrong result is a bug, because the next run would give the same one. That doesn't work for the model's answer: until 23.12.2026, 299 to 305 of 308 field checks came out right per run with nothing changed. An eval therefore measures instead of passing or failing. It runs the golden emails, ten times for the baseline, counts how often each check is right, and compares those counts. It also costs money (about 15 US cents per run), so `npm test` doesn't run it.

Everything that gives the same output for the same input is tested, with no model call: stages 2 to 4, the code around the model call in stage 1 (the schema, and the rules in `extraction-stage.ts` and `prefix-assignment.ts`) and the pipeline that joins them. In those tests a fake or the golden labels stand in for the model's answer. Unit tests sit next to their files; the tests that run several parts together are in `tests/` (`tests/README.md`). The eval's own code, such as the gate and the comparison rules, gives the same output for the same input too, so it has vitest tests next to its files here. Why both: `docs/EXPLANATIONS.md`, entry 2.

**Where the eval reads the model's answer.** At the end of stage 1, where the rest of the pipeline receives it: after the code that turns the model's text into the extraction (parsing, the schema check, the rules in code), before the code that computes something new from it (stages 2 to 4). Read earlier, a check counts errors the code removes: before 5.2, E-21's number checks were wrong in every run because of a list the sorting fixes anyway, so a real model error there (the number missing or misspelled) would have gone unseen. Read later, the eval runs rules that tests already cover and whose inputs it already checks (urgency, 5.1). The code the eval passes through is still tested on its own; it gives the same result every time, so a wrong check at that point is always the model's. Whether a value has a golden label decides nothing: the policy test uses the labels too.

The eval is used in two ways, each with its own order:

- **Making the baseline:** a developer runs `npm run eval -- --repeat 10 -o <file>.json` (ten eval runs in one eval, written to one file), reads that file with `npm run eval:report` and commits it into `baseline/`. promptfoo runs and grades, the report counts; nobody goes through the data. This is done when the extraction stage, the golden set or the checks changed, and after a false alarm. An experiment runs the same way; its export replaces the baseline only if the experiment is adopted, and otherwise goes to `archive/` with its result (*Running an experiment*). Which file to write: *`npm run eval`*, below.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs `npm run eval:needed`, then one `npm run eval`, then `npm run eval:gate`, which compares that run with `baseline/`. This happens on every push that changes an eval input, and every night. On the run page the steps are "Eval needed?", "Eval (one run, real API)" and "Gate".

The baseline has to exist before CI can give a verdict. The two golden-set scripts are part of neither: they run when someone changes the golden set.

---

## Scripts

Each is an npm script, started from the repo root; the file it runs is in `scripts/`, named after it (`eval:gate` → `eval-gate.ts`). They follow the eval's two uses: first the golden-set scripts, which are part of neither; then `eval`, part of both; then `eval:report`, which making the baseline adds, and `eval:summaries`, which reading a failed check adds; last `eval:needed` and `eval:gate`, which CI runs before and after its eval.

| Script | What it does | Run by, and when | API |
|---|---|---|---|
| `npm run golden:check` | validates the golden set, counts the labelled cases | the policy owner or a developer, after editing `golden/cases.ts` | no |
| `npm run golden:coverage` | which emails exercise each situation of `POLICY.md`, and which situations have none | whoever adds or changes a golden email or a rule in `POLICY.md` | no |
| `npm run eval` | one eval run: 22 emails, 16 checks each | CI: every push that changes an eval input, every night, on demand. A developer: a first look at a few emails | 22 calls, about 15 US cents |
| `npm run eval -- --repeat 10 -o <file>.json` | ten eval runs in one eval, written to one file | a developer: a new baseline, an experiment, a red CI run with nothing changed | 220 calls, about 1 US dollar |
| `npm run eval:report -- <export.json>` | each check over all runs of an export | a developer, after every ten-run eval | no |
| `npm run eval:summaries -- <export.json> <email id>` | one email's answer and thinking summary in each run of an export | a developer, when a check failed or moved | no |
| `npm run eval:needed -- <before> <after>` | whether a push needs the eval | CI, on every push, before the eval. A developer: before a push | no |
| `npm run eval:gate -- <export.json>` | one eval run against `baseline/`: green, red or no verdict | CI, after every eval. A developer: on a CI run's export | no |

### `npm run golden:check`

**What it does.** Validates every test case and prints how many are labelled. The validation itself is in `golden/cases.ts`: its last line runs `validateGoldenSet`, so every import of the golden set validates it, promptfoo's and the tests' included. The script only does that import and prints the result as a short message instead of a stack trace. It rejects a case that breaks a rule of `golden/case-schema.ts`, such as:

- an order number, customer number or deadline that doesn't occur in the email text (R-02);
- a requested action on spam (R-07);
- labels without a `policyVersion`, or the other way round;
- an intent type the extraction schema doesn't have, a situation not in `golden/situations.ts`, a duplicate ID.

**Run by, and when.** The policy owner after changing a label; a developer after changing an email text or adding an email (how: `.claude/rules/golden-set.md`). Before the next eval.

**Why.** The golden set is the answer key every eval is graded against. A label with a typo, such as an order number that isn't in the email, makes a check wrong in every run, and the eval would show it as the model's mistake. The script finds what the schema can find in a second and for free, case by case; an eval would cost money and stop at the same error. CI doesn't run it: the tests import the golden set, so a broken case already fails `npm test` there. The count "Labelled: x/22" mattered while the set was being labelled in Modules 2 and 3 (`labels: null` means not labelled yet); today it says 22/22.

```
$ npm run golden:check
Golden set valid. Labelled: 22/22
```

With E-01's order number mistyped and its `policyVersion` removed (exit code 1):

```
Golden set invalid:

E-01:
✖ labels and policyVersion are set together
  → at policyVersion
✖ "A-61151" does not occur in the email (R-02)
  → at labels.orderNumbers[0]
```

**Code:** `scripts/golden-check.ts`; the rules in `golden/case-schema.ts`.

### `npm run golden:coverage`

**What it does.** Prints which golden emails exercise each situation in `golden/situations.ts`, and which situations no email has yet. A situation is something an email can contain that `POLICY.md` decides or a convention of `LABELLING.md` covers, such as "a request phrased as a question (R-06)"; each test case lists its own in `exercises`. Below that come each email with its situations, and the intents and urgency the labels give.

**Run by, and when.** Whoever adds or changes a golden email, before and after the change. The policy owner after changing a rule in `POLICY.md`, which updates the situations and the cases' `exercises` in the same commit.

**Why.** The golden set is built so that one email exercises several rules, and one rule is exercised by several emails, each in a different situation. A changed email text can take away a situation's last email, and no test or check would notice; this script shows it. Its list "Without an email" is the to-do list for the golden set. It decides nothing, so CI doesn't run it: a situation without an email is allowed (none today). How to give a situation to an email: `.claude/rules/golden-set.md`.

Shortened:

```
$ npm run golden:coverage
Golden set coverage: 67 situations, 0 without an email

Without an email:

By situation (POLICY.md's order, then LABELLING.md's):
  a deadline in the customer's own words (R-02)
    E-04, E-08, E-12, E-22
  a deadline in another language (R-02)
    E-03
  …

By email:
  E-01
    a request phrased as a wish or a need (R-06)
    two orders, both asked about on purpose (R-08)
  …

Intents (22 labelled emails):
  order_status      E-01, E-06, E-07, E-11, E-21
  cancellation      E-08, E-16
  …

Urgency:
  high    E-04, E-12, E-14, E-21
  medium  E-03, E-08, E-18, E-22
  low     E-01, E-02, E-05, …
```

**Code:** `scripts/golden-coverage.ts`; the situations in `golden/situations.ts`.

### `npm run eval`

**What it does.** The eval: promptfoo sends the 22 golden emails through the extraction stage, with the real `extractEmail` and model, and grades each extraction with the 16 checks. It prints a table and keeps the eval in promptfoo's local database (`npx promptfoo view` shows it in the browser). With `-o <file>.json` it also writes the eval to a file: the export that the report and the gate read (*What an eval writes*, below). It exits with code 100 when any email has a wrong check. Until 23.12.2026 that was every run. CI turns that exit code off and lets the gate decide.

**Run by, and when.**

- One run, `npm run eval`: CI, on every push that changes an eval input, every night at 03:17 UTC, and from the "Run workflow" button in the Actions tab. A developer, for a first look at a few emails after a change: `npm run eval -- --filter-pattern 'E-1[45]'`.
- Ten runs, `npm run eval -- --repeat 10 -o <file>.json` (about 3 minutes): a developer, for a new baseline, an experiment, or after a red CI run on an unchanged extraction stage (*Does every run go into the baseline?*). Always with `-o`: the report and the gate read a file, and without it the eval is only in promptfoo's database (then `npx promptfoo export eval <eval id> -o <file>.json`). Which file:
  - **A new baseline:** straight into the folder, named after the step that made it: `-o evals/baseline/eval-5.2-repeat10.json`. Move the old exports to `archive/` in the same commit (`git mv`). Never an existing name: promptfoo would overwrite the current baseline.
  - **An experiment, or after a red CI run:** `-o eval-repeat10.json`, in the repo root. Its export goes into `baseline/` only if the experiment is adopted or the red run was a false alarm, and until then the gate must not count it. An experiment's export that isn't adopted goes to `archive/`, with its numbers in `docs/measurements.md`. Git ignores `eval-*.json` in the repo root, so it isn't committed by mistake.
- Another model, everything else unchanged: put `EVAL_MODEL=<model id>` in front, as in `EVAL_MODEL=claude-opus-5-6 npm run eval -- --repeat 10 -o <file>.json`. Without it the eval measures the model `extractEmail` uses. The export names the model in each result's `provider.id`.

**Why.** The model answers differently each time, with nothing changed. One run is enough for the gate's question, "is a check wrong that was never wrong?", at 15 US cents per push. Whether a check got better or worse takes ten runs, compared with the baseline's ten (*Fisher's exact test, in practice*). The nightly run catches changes on Anthropic's side, which come without a commit.

**Code:** `eval/` (*Where the code is*, below).

#### What an eval writes

promptfoo writes an eval as one JSON file (`npm run eval -- -o <file>`, or `npx promptfoo export eval <eval id> -o <file>` afterwards). It holds one result per email and run: the baseline has 220 (22 emails × 10 runs) of about 480 lines each, mostly copies of the config, token counts and timings, hence its 105,000 lines. Two of them, simplified:

```
E-07, run 1 of 10
  email:   "… bezüglich unserer Nummer 78432 hätte ich eine Rückfrage …"
  labels (expected):
    order numbers: none
    deadline: none

  answer (received):
    order numbers: 78432
    deadline: none
  checks:
    schemaValid      ✓
    orderNumbers     ✗   got 78432; expected none
    deadlinePresent  ✓

E-07, run 2 of 10
  email:   (same)
  labels (expected):  (same)

  answer (received):
    order numbers: 78432
    deadline: none
  checks:
    schemaValid      ✓
    orderNumbers     ✗   got 78432; expected none
    deadlinePresent  ✓
```

All ten runs of E-07 look like this. The email and the labels are the same in every run; only the answer and the ✓ and ✗ could change. A real result holds all checks; in the file, the labels are under `testCase.metadata.labels`, the answer under `response.output`, and the checks under `gradingResult.componentResults` (`pass`, `reason`). Since 17.12.2026 the thinking summary is under `response.metadata.thinkingSummary`, missing where the model didn't think (`docs/GLOSSARY.md`, thinking summary); `npm run eval:summaries` prints them. What the gate takes from it: *What the gate compares*, below.

### `npm run eval:report`

**What it does.** Reads the export of a repeated eval and prints, for each check, in how many runs it was right and which answers it saw. It grades nothing: the ✓ and ✗ are the ones promptfoo stored. It refuses an export with an ERROR (no answer, so that result's checks would be missing from the count).

**Run by, and when.** A developer, after every ten-run eval. Nothing starts it automatically, and CI doesn't run it.

- **New baseline:** read the export before committing it into `baseline/`. It shows which checks will be guarded, and gives the numbers for *Which checks are guarded* below and for `docs/measurements.md`.
- **Experiment:** run it on the experiment's export and on the baseline, and compare each check with the table in *Fisher's exact test, in practice*. A check at 10/10 in the baseline that drops to 6/10 is harmed.
- **After a red CI run with nothing changed:** run the eval ten times and read the red check. At 6/10 or lower it is harmed; otherwise it was a false alarm, and two files go into `baseline/` (*Does every run go into the baseline?*).

**Why.** One run can't tell a wobbling check from a broken one; ten runs per check can, and the report is how a person reads them. promptfoo's view counts all results together and has no summary per email across repeats. The report decides nothing itself, so it isn't in CI; the gate is the part that decides, on one run.

The 5.1 baseline (09.12.2026), shortened:

```
$ npm run eval:report -- evals/baseline/eval-5.1-repeat10.json
eval-f37-2026-12-09T13:45:14: 22 emails, 10 run(s) each

Right in some runs, wrong in others (right/runs, answers seen):
E-08  deadlineStated            8/10  "bis Freitag" 8×, "Freitag" 2×
E-12  deadlineStated            6/10  "bis zum 30.04." 6×, "30.04." 4×
…

Wrong in every run:
E-07  orderNumbers              0/10  ["78432"] 10×
…

Right in every run: 317 of 330 checks

run                        1   2   3   4   5   6   7   8   9  10
field checks right/308   302 301 301 300 302 301 301 302 300 299
emails right/22           17  16  16  16  17  16  16  17  15  16

All runs together (compare with the boxes in the view):
  schemaValid              220/220
  intents.order_status     210/220
  …

Intents the model reported, lowest confidence first:
email intent             in label  reported  confidence
E-16  document_request   NO        1/10      0.55
E-18  order_status       NO        10/10     0.55–0.70
…
```

It has four parts:

1. **Each check over the runs:** wobbling, wrong in every run, or right in every run. A check right in every baseline run is guarded; the table under *Which checks are guarded* is this part of the baseline's report.
2. **Totals per run and over all runs:** how much runs differ with nothing changed. The totals over all runs must equal the boxes in `npx promptfoo view`.
3. **The confidence of every intent the model reported, next to the label:** whether a low confidence goes with a wrong intent. In the 5.1 baseline, both reports below 0.6 were intents the label doesn't have.
4. **Every wording of `requestedAction`, next to the email's label:** the checks compare whether there is an action (`requestedAction`) and how many (`requestedActionCount`), not what they say. An answer that leaves one action out and invents another has the right number and passes both. An invented action is an error that is never acceptable (`docs/success-criteria.md`), so a person reads this part for every new baseline.

**Code:** `scripts/eval-report.ts` reads and prints; `report/report.ts` counts.

### `npm run eval:summaries`

**What it does.** Prints, for one email of an export, each run's answer on one line, its output tokens and the model's thinking summary (`docs/GLOSSARY.md`, thinking summary). Where a run has no summary, it says why: the model didn't think, or the export is from before 17.12.2026, when summaries weren't requested.

**Run by, and when.** A developer, when a check failed or moved: step 4 of *Running an experiment* starts here, and so does the error analysis of a new baseline.

**Why.** A summary suggests what the model weighed, which a check's ✗ doesn't show. It proves nothing: another model writes it, and it can leave out what moved the answer (`docs/decisions/eval-harness.md`, Thinking summaries). Whether the model thought at all shows only here: in the export, `response.tokenUsage.completionDetails.reasoning` is always 0, because the provider reports only prompt and output tokens and Anthropic counts the thinking inside the output tokens. A run with no summary and about as many output tokens as the answer alone did not think.

The baseline of 17.12.2026, shortened:

```
$ npm run eval:summaries -- evals/archive/eval-5.4-summaries-repeat10.json E-16
E-16 in eval-bXd-2026-12-17T15:55:34: 10 run(s), 10 with a thinking summary

Run 1 (267 output tokens)
Answer: {"intents":[{"type":"complaint","confidence":0.8},{"type":"cancellation","confidence":0.9}],"orderNumbers":["A-52140"],…}
Summary: I'm weighing whether the return label request counts as "other" or falls under the complaint, and I'm settling on keeping complaint and cancellation. …
…
```

**Code:** `scripts/eval-summaries.ts` reads and prints; `report/thinking-summaries.ts` picks the lines.

### `npm run eval:needed`

**What it does.** Compares two commits and says whether the changed files include an eval input: a file whose change can move an eval run or the gate's verdict. That is every file under `evals/` (this README too), every file the eval's root files import, as the TypeScript compiler resolves them (the root files are the files promptfoo loads and `scripts/eval-gate.ts`; today the compiler adds `src/1-extraction/extract.ts` and `schema.ts`), `package.json`, `package-lock.json`, `tsconfig.json` and the CI workflow. In CI it hands its verdict to the steps after it.

**Run by, and when.** CI, on every push, before the eval: it compares the commit before the push with the pushed one. Scheduled and manual runs skip it and always run the eval. A developer, before a push, to see whether it will start a paid eval: `npm run eval:needed -- origin/main HEAD`.

**Why.** An eval run costs money, and a push that changes no eval input can't change the eval's result or the gate's verdict. The nightly run is the safety net for anything this misses. When git or the compiler fails, the script exits with 1, so CI fails instead of skipping the eval without knowing. The first push of a branch has no commit to compare with, so the eval runs.

```
$ npm run eval:needed -- 00d76c9~1 00d76c9
Eval not needed: 10 changed files, none an eval input.

$ npm run eval:needed -- b02862e~1 b02862e
Eval needed: 14 of 26 changed files are eval inputs:
  evals/README.md
  evals/assertions/fields.test.ts
  …
```

**Code:** `scripts/eval-needed.ts`; what counts as an eval input in `eval-needed/eval-needed.ts`; the eval's root files in `eval-needed/tsconfig.eval-root-files.json`.

### `npm run eval:gate`

**What it does.** Judges one eval run against `baseline/`: green, red or no verdict. It is not an eval: it calls no model and grades nothing. It reads the ✓ and ✗ that promptfoo stored and decides which ✗ count. A ✗ on a check that was ✓ in every baseline run turns the run red; any other ✗ is listed and never decides. The same file always gets the same verdict.

**Run by, and when.** CI, after every eval, on that run's `eval-result.json`. A developer, rarely: on a CI run's `eval-result.json` from its run page (kept for 90 days), or on a one-run export of their own.

**Why.** CI needs a verdict from one run that doesn't flip by chance. A model isn't right in all checks in every run (until 23.12.2026 it never was), so "any ✗ is red" would turn CI red for no reason. Why only checks that never failed in the baseline decide: *Which checks are guarded, and why only those*, below. What to do after a red run: *Does every run go into the baseline?*

Exit code 0 is green, 1 red, 2 no verdict. There is no verdict, never green, when a result is an ERROR (no answer to check), when the export has more than one run per email, when its emails or labels differ from the baseline's, or when it was graded with other checks than the baseline.

A red run against the 5.1 baseline (09.12.2026; made by hand: a copy of the first baseline run, with E-01 `orderNumbers` set to wrong), shortened:

```
$ npm run eval:gate -- eval-result.json
Eval run: …
Baseline: evals/baseline/eval-5.1-repeat10.json

RED: 1 check(s) wrong that were right in every baseline run.
These decide the result:
  ✗ E-01  orderNumbers             right in 10/10 baseline runs: got [], expected ["A-61150"]

Also wrong, as in some or all baseline runs (expected, not deciding):
    E-07  orderNumbers             right in 0/10 baseline runs: got ["78432"], expected []
    E-16  intents.complaint        right in 0/10 baseline runs: got ["complaint","cancellation"], expected ["cancellation"]
    …

A red run is a reason to look, not proof: see evals/README.md.
```

The same run without the change is green: `GREEN: every check that was right in every baseline run is right.`, then the same "Also wrong" list.

**Code:** `scripts/eval-gate.ts` reads and prints; `gate/gate.ts` decides; the baseline is in `baseline/`.

---

## Which checks are guarded, and why only those

A check is **guarded** if it was right in every run in `baseline/`. CI runs the eval once per push that changes an eval input, and once a night. The gate (`gate/gate.ts`) looks at every wrong check in that run:

- right in every baseline run → **red** (exit code 1);
- wrong in some or all baseline runs → listed under "Also wrong, as in some or all baseline runs", **never deciding**.

**As of 23.12.2026** (baseline `eval-5.5-opus-5-6-repeat10.json`: Opus 5.6 with the prompt of Module 5.5): all 330 checks are guarded, because each was right in all ten runs. So any ✗ turns CI red. Since 24.12.2026 the config has a check that baseline doesn't have (`requestedActionCount`), and E-02 has another label: the gate gives no verdict until Module 5.6 makes the next baseline.

That doesn't mean no check can fail. Ten runs without an error still allow that up to about 1 run in 4 has one (0.74¹⁰ ≈ 0.05). The nightly runs will show how often it happens; what to do then: *Does every run go into the baseline?* The baselines from 09.12. to 23.12.2026 had 317 to 321 guarded checks; which ones wobbled or failed is in `docs/measurements.md`.

### What the gate compares

An example with the baseline of 17.12.2026, in which E-07 `orderNumbers` was always wrong. Suppose a CI run's answer for E-07 also invented a deadline. The gate looks only at the ✗ in the CI run, and for each one at the same check of the same email in every baseline run:

```
CI run, E-07              baseline, E-07 (10 runs)                         verdict
  schemaValid      ✓      not looked up: only a ✗ is
  orderNumbers     ✗      orderNumbers     ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗ ✗    0/10    listed, never decides
  deadlinePresent  ✗      deadlinePresent  ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓   10/10    red
```

- **Every ✗, not just the first.** The gate goes through all 22 emails of the CI run. One red is enough to make the run red, but it lists every ✗, so you see all of them at once.
- **A check belongs to one email.** E-07 `orderNumbers` is compared only with E-07 `orderNumbers` in the baseline, never with E-21's.
- **No threshold.** A check is guarded only if it is ✓ in every baseline run: in `gate.ts`, the number of ✓ must equal the number of runs. One ✗ is enough to unguard it, however many runs there are: 100 of 101 is not guarded. Why not a rate such as 99 %: next section.
- **The baseline files are added up.** Usually there is one, the ten-run export; after a false alarm two more go in (*Does every run go into the baseline?*). From 16.12. to 17.12.2026 there were three, 21 runs per email.
- **Not compared:** the email text, the labels and the answer. The gate reads the texts and labels only to refuse a verdict when the baseline was graded against other ones, and it never reads the answers: they are for the report and for people. It also reads whether a result is an ERROR (no answer, so no ✓ or ✗; without that, the email would look green) and each check's reason, which it prints next to a ✗.

### Why a 9/10 check can't decide a CI run

A check that was right in 9 of 10 runs fails in about 1 of 10 CI runs with nothing changed. One such check alone would turn CI red now and then for no reason. Several of them together do it most of the time: in 7 of the 10 runs of the 5.1 baseline, at least one of the seven wobbling checks was wrong. A gate that guarded those checks too would have been red in about 7 of 10 runs while nothing was broken. People learn to ignore a red that comes most days, and then they ignore the real one too.

So the gate only guards checks that have never failed. That is a tripwire placed where trips are rare. It is not a statistical test.

This holds however large the baseline grows: one ✗ in 101 runs unguards a check, as one in 10 does. With a rate instead, such as "guarded from 99 %", a check that caused a false alarm would stay guarded after its red run went into the baseline (100 of 101), and could cause the next one, about once in 100 CI runs, for as long as the baseline lasts. With "every run", each check can raise a false alarm at most once per baseline. The price: a check that has failed once is watched only by ten-run comparisons (*What the unguarded checks cost*).

### What the unguarded checks cost

An unguarded check can't tell you that something broke. Until 09.12.2026, E-16 had one intents check for the whole list, wrong in every run because the model adds `complaint`. If a change had also made the model drop `cancellation`, that check would still have been wrong and the gate green. Since then `intents.cancellation` is a check of its own, so that change turns CI red. In the same way `deadlinePresent` guarded E-12's deadline while its wording wobbled.

Since 23.12.2026 no check is unguarded. Once one is, a change that makes it worse shows only in the ten-run comparison (*Fisher's exact test, in practice*, below). Coarser and narrower checks (`docs/GLOSSARY.md`) are why `intents.cancellation` and `deadlinePresent` were guarded on those emails; `docs/decisions/eval-assertions.md` has the reasons.

---

## Fisher's exact test, in practice

Fisher's exact test answers this question: if two sets of runs had the same failure rate, how often would chance alone spread the failures this unevenly between them? We count a difference as real when chance would produce it less than 1 time in 20 (one-sided, α = 0.05). For 10 runs against 10, that gives this table (source: `docs/decisions/noise-and-comparing-runs.md`):

| Right in the baseline | Counts as better from | Counts as worse at |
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

What this means for us:

- **One CI run proves nothing, even for a guarded check.** If a 10/10 check fails once, that is 10/10 against 0/1. Chance puts the single failure into the new run 1 time in 11 (about 9 %), which misses the 1-in-20 bar. For a 9/10 check failing once (9/10 against 0/1) it is 2 times in 11 (about 18 %), which can't be told apart from noise. So a red run is a reason to look, and ten runs give the answer.
- **The answer comes from ten runs.** `npm run eval -- --repeat 10 -o eval-repeat10.json` costs about 1 US dollar. Read the check with `npm run eval:report -- eval-repeat10.json`. A check that was 10/10 in the baseline counts as harmed at 6/10 or lower. At 7/10 to 9/10 it is not shown to be harmed.
- **Wobbling checks are judged only this way, and only for harm.** With a baseline of 7/10 to 9/10, ten runs can't show an improvement. Even if a check is right in every run after the change, it takes 20 runs per side at 7/10, 25 at 8/10 and 50 at 9/10. Experiments and their verdicts: `docs/backlog.md`, *Open experiments*.
- **Guarded doesn't mean never wrong.** A check that fails 1 time in 20 is still right in all ten runs in about 60 % of ten-run evals (0.95¹⁰ ≈ 0.60). So the gate can raise a false alarm. The nightly runs count how often that happens (`docs/measurements.md`, the CI section). What to do after one: the next section.

---

## Running an experiment

The order that came out of 5.3. The reasons are in `docs/decisions/noise-and-comparing-runs.md`, the runs in `docs/measurements.md` (5.3).

An experiment is for a generalization failure: the prompt states what `POLICY.md` and `LABELLING.md` decide, and the model still gets it wrong. When the prompt doesn't state it, the failure is a specification failure: write the rule into the prompt instead, all such rules in one change (`docs/GLOSSARY.md`; `docs/decisions/noise-and-comparing-runs.md`, Specification gaps first, 19.12.2026).

1. **Fix the wording and the decision rule before the run:** the target check, what counts as harmed, and what each outcome leads to. A rule set after the result can be bent toward it.
2. **One full ten-run eval of the whole change,** judged per check against `baseline/`. Read every check that moved, not only the target: in 5.3 a change to the number descriptions moved the intents of other emails.
3. **A guarded check that fails gets a closer look, even when the table says "not harmed".** Ten runs can't tell a check that never fails from one that fails 1 time in 5. Look at its history in `archive/` (runs of the same prompt and model are comparable, runs of an earlier prompt only context), at whether the changed text gives it a reason, and run a diagnosis.
4. **If checks moved: diagnosis runs before a new wording.** First read the thinking summaries of the moved checks (`npm run eval:summaries`): they suggest which sentence to suspect, and prove nothing. Variants that each leave out one suspect sentence, run on the emails whose checks moved only, plus a control run of the unchanged prompt right before or after them, which tells the change from drift (`docs/GLOSSARY.md`). For example `npm run eval -- --filter-pattern 'E-(07|21)' --repeat 10 -o eval-variant-a.json`: ten runs per email, about 10 US cents for the first email and 4 for each further one. A diagnosis run decides nothing.
5. **A full ten-run eval of the chosen wording decides.** Its export goes into `baseline/` if adopted; every other export of the experiment goes to `archive/`.

Not: trying wordings until one scores best. With 22 known emails, that tunes the prompt to the golden set.

---

## Does every run go into the baseline?

**No.** `baseline/` holds the exports of the current extraction stage: its ten-run export, and two more files for each confirmed false alarm. CI never writes to it; every change to it is a commit a developer makes. When the extraction stage, the golden set or the checks change, a new ten-run export replaces it. It grows only after a false alarm: a guarded check was red in CI, and ten new runs show it isn't harmed. Then two files go in: those ten runs, and the red CI run itself, because only the red run shows that the check can fail (third row below).

| What happened | What happens to `baseline/` | Why |
|---|---|---|
| A CI run is green (push or nightly) | Nothing. The run's `eval-result.json` stays on the run page for 90 days. A green nightly run counts toward the false-alarm tally. | A green run has every guarded check right. Adding it would keep every guarded check guarded, and every unguarded check was already wrong at least once. No future verdict would change; only the folder would grow. |
| CI is red after a push that changed an eval input | Nothing. Fix the change. If the change is meant to improve the extraction stage, it is an experiment: ten runs against the baseline. | The change is the first suspect. Adding the red run would unguard exactly the check the change broke. |
| CI is red, nothing relevant changed (usually a nightly run) | Run ten times and judge the check with the table in *Fisher's exact test, in practice*. **Harmed** (6/10 or lower): keep the baseline and look for the cause, such as a change at the provider. **Not harmed**: add two files in one commit: the ten-run export, and the red run's own `eval-result.json` from its run page, renamed because every run's artifact has that name. Its link under Artifacts opens the file in a browser tab instead of downloading it (the workflow uploads it unzipped); the tab's text is the file. | Only the red run shows that the check can fail. A check that fails about 1 time in 30 comes back 10/10 in ten new runs about 70 % of the time ((29/30)¹⁰ ≈ 0.71). With the ten-run file alone, the check would stay guarded (20/20) and the same false alarm could come back. With both files it is 20/21, so it is no longer guarded. However many runs the folder already holds, the same applies: without the red run every run is ✓, with it one is ✗. Last done on 16.12.2026, for CI #121 (E-16 `intents.other`, 8/10 in the ten runs). |
| An experiment is adopted, or the extraction stage changes otherwise | Its ten-run export replaces everything in the folder, in the same commit; the replaced files move to `archive/`. | The baseline describes the current extraction stage. Runs of the old one would describe a different one. Last done on 23.12.2026: new prompt and Opus 5.6 (5.5). |
| A golden email or a label changes | The gate gives no verdict until the baseline is run again. Run ten times, and replace the folder's contents with that export; the replaced files move to `archive/`. | The old runs were graded against other texts or labels. Last done on 23.12.2026, after nine emails changed (5.5). |
| A check changes: added, removed or graded differently (`eval/assertions/`, `eval/promptfooconfig.yaml`) | Run ten times with the new checks and replace the folder's contents with that export, in the same commit; the replaced files move to `archive/`. | The old runs were graded with other checks. The gate gives no verdict when the names of the checks differ; a check graded differently under the same name it can't see, so the rule has to hold. Last done on 23.12.2026: a deadline must be quoted exactly (5.5). |

The gate adds up every file in the folder, whatever the number of runs in each. Why it doesn't simply grow with every run:

- **With every run, red runs included:** every check that ever failed would become unguarded, real breaks included. The gate would get quieter after each incident until it guarded nothing.
- **With only the green runs:** nothing would change except the folder's size (first row above).

A check that a false alarm has unguarded stays unguarded until the folder is replaced by a new ten-run export.

---

## Where the code is

The folders say what a thing is, not when it runs (`docs/decisions/src-layout.md`).

```
evals/
  golden/                 the golden set; validated whenever it is imported
    cases.ts                the 22 test cases: emails, labels, situations
    case-schema.ts          the rules every test case must keep
    situations.ts           the situations of POLICY.md and LABELLING.md a golden email can carry
  eval/                   the eval: everything promptfoo loads
    promptfooconfig.yaml    the only list of the checks
    golden-tests.ts         the golden set as promptfoo test cases, labels as metadata
    extraction-stage-provider.ts
                            the provider: runs the extraction stage with the
                            real extractEmail
    assertions/             the checks: schemaValid (schema-valid.ts), the others
                            (field-checks.ts)
      helpers/                what counts as right: compare.ts, deadline.ts
  baseline/               the exports of the current extraction stage: the
                          ten-run export, plus two files per false alarm
  archive/                exports that left baseline/, and experiment runs;
                          the gate never reads them (archive/README.md)
  report/                 report.ts: each check over the runs of one eval;
                          thinking-summaries.ts: one email's answers and
                          thinking summaries
  gate/                   gate.ts: the verdict on one eval run
  eval-needed/            does a push need the eval?
    eval-needed.ts          which changed files are eval inputs
    tsconfig.eval-root-files.json
                            the eval's root files, whose imports are eval inputs
  scripts/                what npm run starts, one file per npm script
```

Each folder but `baseline/`, `archive/` and `scripts/` holds the code of one group of npm scripts: `golden:check` and `golden:coverage`, `eval`, `eval:report` and `eval:summaries`, `eval:gate`, `eval:needed`. Tests (`*.test.ts`) sit next to the file they test. The scripts read files, refuse what they can't use and print; the logic is in the folders above. `report/`, `gate/` and `eval-needed/` make no API call: the report, the summaries and the gate read an exported eval, `eval-needed.ts` the files a push changed.

Pipeline code never imports from `evals/`; scripts and tests may import the golden set.

More: `docs/EXPLANATIONS.md`, entries 1, 2, 3, 5 and 6. The rules in full are in `docs/decisions/noise-and-comparing-runs.md`, `docs/decisions/ci.md` and, for the golden set, `docs/decisions/golden-set.md`.
