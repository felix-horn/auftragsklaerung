# Explanations

Quick lookups: why something is built the way it is. Each entry should take under a minute to read. What a folder holds is in its `README.md`, what a word means in [`GLOSSARY.md`](GLOSSARY.md). The full reasoning is in `docs/decisions/` and in the code comments; where this file disagrees with them, they are right.

Entry numbers are IDs and never change, so they aren't in order. Retired on 04.12.2026, because a map of files belongs in the folder's README: 8 (the test levels, now in `tests/README.md`), 9 (the ERP files, now in `src/README.md` and `mock-erp/README.md`) and 10 (`src/`, now in `src/README.md`).

## Contents

- Evals
  - [1. What is promptfoo, and why do we use it?](#1-what-is-promptfoo-and-why-do-we-use-it)
  - [2. Why not just vitest?](#2-why-not-just-vitest)
  - [3. Why is `evals/` so big?](#3-why-is-evals-so-big)
  - [6. What does the baseline do, and when does it change?](#6-what-does-the-baseline-do-and-when-does-it-change)
- Golden set
  - [4. `POLICY.md` or `LABELLING.md`?](#4-policymd-or-labellingmd)
  - [7. Why is a deadline not an escalation signal?](#7-why-is-a-deadline-not-an-escalation-signal)
- Extraction
  - [5. How do we make sure the answer fits the schema?](#5-how-do-we-make-sure-the-answer-fits-the-schema)
  - [8. Code or model?](#8-code-or-model)

---

## Evals

### 1. What is promptfoo, and why do we use it?

promptfoo is a test runner for model calls. It sends each of the 22 golden emails through the extraction stage, with our real extractor `extractEmail`, checks every field of the answer against its label, and stores every result. That gives an accuracy number per check that can be repeated (`--repeat 10`) and compared between versions of the extraction stage.

| Key in `evals/eval/promptfooconfig.yaml` | File | Job |
|---|---|---|
| `providers` | `evals/eval/extraction-stage-provider.ts` | runs the extraction stage with the real `extractEmail` |
| `tests` | `evals/eval/golden-tests.ts` | the 22 emails, with their labels as metadata |
| `defaultTest.assert` | `evals/eval/assertions/` | 16 checks per email: the shape, one per intent type, one per other field, how many actions are requested, and whether there is a deadline |

The model never gets a label, `POLICY.md` or `LABELLING.md`.

---

### 2. Why not just vitest?

We use both. vitest tests code that gives the same answer every time and calls no API: the comparison rules, `deriveMessageUrgency`, the gate. promptfoo measures the extraction stage, whose model request costs money (about 15 US cents per eval run) and can answer differently each time: until 23.12.2026, 299 to 305 of 308 field checks were right with nothing changed.

Rule of thumb: if the question needs the model to answer it, it's an eval. The eval reads the model's answer where the pipeline uses it, at the end of stage 1: after code that changes the answer (sorting the numbers by prefix), before code that computes something new from it (urgency). That code is tested with vitest, and since it gives the same result every time, every wrong check in the eval is the model's.

---

### 3. Why is `evals/` so big?

About 2,600 lines of code and labels, plus one 105,000-line data file: the baseline (entry 6). If the model gave the same answer every time, the golden set, the comparison rules and the assertions would be enough. The report, the gate and the baseline exist because it doesn't.

| Part | Files | Why it's there |
|---|---|---|
| golden set | `golden/cases.ts`, `case-schema.ts`, `situations.ts`, `scripts/golden-coverage.ts` | the emails, their right answers, and which situations they cover |
| what counts as right | `eval/assertions/helpers/compare.ts`, `deadline.ts` | lists ignore order but count duplicates; a deadline must be present before its words are compared |
| assertions | `eval/assertions/` | the checks: one per intent type, one per other field, the number of actions, deadline presence; a broken answer counts as wrong in every field instead of dropping out of the count |
| report | `report/report.ts`, `scripts/eval-report.ts` | each check over ten runs: always right, always wrong, or wobbling |
| gate | `gate/gate.ts`, `scripts/eval-gate.ts`, `baseline/` | the CI verdict (entry 6) |
| eval inputs | `eval-needed/eval-needed.ts`, `scripts/eval-needed.ts`, `eval-needed/tsconfig.eval-root-files.json` | an eval run costs money, so CI runs one only for a push that can change its result |
| tests | `*.test.ts` | for all of the above, because a wrong comparison makes every number wrong |

[`evals/README.md`](../evals/README.md) has the tree.

*As of 09.12.2026.*

---

### 6. What does the baseline do, and when does it change?

`evals/baseline/` holds ten eval runs of the unchanged extraction stage. It answers two different questions:

| | CI gate | Experiment |
|---|---|---|
| Question | Did a check break that never broke? | Did my change make a check better or worse? |
| Runs | 1, on every push that changes an eval input, and every night | 10, by hand, against the baseline's 10 |
| Rule | wrong now, but right in all 10 baseline runs (a guarded check) → red | the table in `docs/decisions/noise-and-comparing-runs.md` (worked out from Fisher's exact test): 0/10 counts as fixed from 4/10; 10/10 counts as harmed at 6/10 |

It changes when the extraction stage or the golden set changes, and after a confirmed false alarm; a green CI run never goes into it. A change to the checks needs a new one too. [`evals/README.md`](../evals/README.md) has what to do in each case ("Does every run go into the baseline?") and which checks are guarded today.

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

### 8. Code or model?

For each decision in stage 1: can a fixed rule make it for every case `POLICY.md` covers, from the form of the text or from facts already extracted, without understanding what the customer means?

- **Yes: code.** Which list "K-62418" goes in follows from the prefix (R-09 Stufe 1); that Werbung gets no requested action follows from the category (R-07). Code decides these even where the model gets them right, because 10/10 on 22 emails promises nothing for the next email.
- **No: the model.** Which orders an email is about needs reading. E-06 also names an order that has already arrived, and E-11 one in a quoted older message; a regular expression would collect both.

Every decision, one by one: `docs/decisions/pipeline.md`, *Code or model*.

