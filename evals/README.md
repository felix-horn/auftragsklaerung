# evals/

What measures the extractor: the golden set, the promptfoo eval with its checks, the report, and the CI gate with its baseline. Pipeline code never imports from here; scripts and tests may import the golden set.

```
evals/
  promptfooconfig.yaml   the eval: 22 golden emails through extractEmail, 8 checks each
  providers/
    extract-email.ts       the provider: calls the real extractEmail
  golden-tests.ts        the golden set as promptfoo test cases, labels as metadata
  golden/                the golden set (emails, labels, situations) and what
                         counts as right (compare.ts, deadline.ts)
  assertions/            the 8 checks: schemaValid, and one per field
  report.ts              npm run eval:report: each check over a repeated eval
  gate.ts, gate-cli.ts   npm run eval:gate: the CI verdict on one eval run
  baseline/              the exports the gate compares with
  eval-inputs.ts, eval-needed-cli.ts, tsconfig.eval-inputs.json
                         npm run eval:needed: does a push need the eval?
```

A **check** is one of the 8 results for one email, so an eval run has 22 × 8 = 176 checks. The model answers differently each time it is asked, with nothing changed. Everything below follows from that.

---

## Which checks are guarded, and why only those

A check is **guarded** if it was right in every run in `baseline/`. CI runs the eval once per push that changes an eval input, and once a night. The gate (`gate.ts`) looks at every wrong check in that run:

- right in every baseline run → **red** (exit code 1);
- wrong in some or all baseline runs → listed under "Also wrong, as in some or all baseline runs", **never deciding**.

**As of 04.12.2026** (baseline `eval-4.8-repeat10.json`, 25.11.2026): 165 of 176 checks are guarded. These 11 are not:

| Check | Right in the baseline | Why it isn't guarded |
|---|---|---|
| E-07 orderNumbers | 0/10 | always wrong: extracts the bare 78432 |
| E-16 intents | 0/10 | always wrong: adds `complaint` |
| E-18 intents | 0/10 | always wrong: adds `order_status` |
| E-21 orderNumbers, customerNumbers | 0/10 each | always wrong: K-62418 in the wrong list |
| E-14 requestedAction | 1/10 | wobbles |
| E-12 intents | 6/10 | wobbles |
| E-12 deadlineStated | 7/10 | wobbles |
| E-08 deadlineStated | 8/10 | wobbles |
| E-12 orderNumbers | 9/10 | wobbles |
| E-17 intents | 9/10 | wobbles |

### Why a 9/10 check can't decide a CI run

A check that was right in 9 of 10 runs fails in about 1 of 10 CI runs with nothing changed. One such check alone would turn CI red now and then for no reason. Several of them together do it most of the time: in 8 of the 10 baseline runs, at least one of the five wobbling checks on E-08, E-12 and E-17 was wrong (in all 10 if you add E-14). A gate that guarded those checks too would have been red in about 8 of 10 runs while nothing was broken. People learn to ignore a red that comes most days, and then they ignore the real one too.

So the gate only guards checks that have never failed. That is a tripwire placed where trips are rare. It is not a statistical test.

### Fisher's exact test, in practice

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
- **The answer comes from ten runs.** `npm run eval -- --repeat 10` costs about 1.25 US dollars. Read the check in `npm run eval:report`. A check that was 10/10 in the baseline counts as harmed at 6/10 or lower. At 7/10 to 9/10 it is not shown to be harmed.
- **Wobbling checks are judged only this way, and only for harm.** With a baseline of 7/10 to 9/10, ten runs can't show an improvement. Even if the changed extractor is right in every run, it takes 20 runs per side at 7/10, 25 at 8/10 and 50 at 9/10. Experiments and their verdicts: `docs/backlog.md`, *Open experiments*.
- **Guarded doesn't mean never wrong.** A check that fails 1 time in 20 is still right in all ten runs in about 60 % of ten-run evals (0.95¹⁰ ≈ 0.60). So the gate can raise a false alarm. The nightly runs count how often that happens (`docs/measurements.md`, the CI section). What to do after one: the next section.

### What the unguarded checks cost

An unguarded check can't tell you that something broke. E-12's deadline wobbles on its wording, so if E-12 dropped its deadline altogether, CI would stay green. E-16's intents check is wrong in every run because the model adds `complaint`. If a change also made the model drop `cancellation`, the check would still be wrong, the gate would still be green, and R-17's urgency raise for a cancellation would go untested. The planned fix is finer checks: for example, whether a deadline is present, as a check of its own apart from its wording. In the 220 baseline answers, deadline presence is right in every one, so it would be guarded (Module 5, first step; `docs/backlog.md`, *Deferred design questions*).

---

## Does every run go into the baseline?

**No.** `baseline/` holds the ten-run export of the current extractor. It grows only after a confirmed false alarm, by two files. When the extractor or the golden set changes, it goes back to a single ten-run export. CI never writes to `baseline/`. Every change to it is a commit made by hand.

| What happened | What happens to `baseline/` | Why |
|---|---|---|
| A CI run is green (push or nightly) | Nothing. The run's `eval-result.json` stays on the run page for 90 days. A green nightly run counts toward the false-alarm tally. | A green run has every guarded check right. Adding it would keep every guarded check guarded, and every unguarded check was already wrong at least once. No future verdict would change; only the folder would grow. |
| CI is red after a push that changed an eval input | Nothing. Fix the change. If the change is meant to improve the extractor, it is an experiment: ten runs against the baseline. | The change is the first suspect. Adding the red run would unguard exactly the check the change broke. |
| CI is red, nothing relevant changed (usually a nightly run) | Run ten times and judge the check with the table. **Harmed** (6/10 or lower): keep the baseline and look for the cause, such as a change at the provider. **Not harmed**: add two files in one commit: the ten-run export, and the red run's own `eval-result.json` from its run page, renamed because every run's artifact has that name. | Only the red run shows that the check can fail. A check that fails about 1 time in 30 comes back 10/10 in ten new runs about 70 % of the time ((29/30)¹⁰ ≈ 0.71). With the ten-run file alone, the check would stay guarded (20/20) and the same false alarm could come back. With both files it is 20/21, so it is no longer guarded. |
| An experiment is adopted | Its ten-run export replaces everything in the folder, in the same commit. | The baseline describes the current extractor. Runs of the old one would describe a different extractor. |
| A golden email or a label changes | The gate gives no verdict until the baseline is run again. Run ten times, and replace the folder's contents with that export. | The old runs were graded against other texts or labels. Last done on 25.11.2026, after E-08's text changed. |

The gate adds up every file in the folder, whatever the number of runs in each. Why it doesn't simply grow with every run:

- **With every run, red runs included:** every check that ever failed would become unguarded, real breaks included. The gate would get quieter after each incident until it guarded nothing.
- **With only the green runs:** nothing would change except the folder's size (first row above).

A check that a false alarm has unguarded stays unguarded until the folder is replaced by a new ten-run export.

---

## Commands

| Command | What it does | API |
|---|---|---|
| `npm run eval` | one eval run: 22 emails, 8 checks each | 22 calls, about 12.5 US cents |
| `npm run eval -- --repeat 10` | ten runs in one eval: baseline and experiments | 220 calls, about 1.25 US dollars |
| `npm run eval:report -- <export.json>` | each check over all runs of an export, per-run totals | no |
| `npm run eval:gate -- <export.json>` | the CI verdict on one run against `baseline/`: exit code 0 green, 1 red, 2 no verdict | no |
| `npm run eval:needed -- <before> <after>` | whether a push between two commits needs the eval | no |
| `npm run golden:check`, `npm run golden:coverage` | validate the golden set; which situations each email exercises | no |

The gate gives **no verdict** (exit code 2), never green, when a result is an ERROR (no answer to check), when the export has more than one run per email, or when its emails or labels differ from the baseline's.

More: `docs/EXPLANATIONS.md`, entries 1, 2, 3, 5 and 6. The rules in full are in `docs/decisions/noise-and-comparing-runs.md` and `docs/decisions/ci.md`.
