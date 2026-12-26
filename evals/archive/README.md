# evals/archive/

Eval exports that are no longer the baseline: former baselines, and the runs of experiments. They are kept here so their answers can be read again without searching git history (5.3 needed the 3.7 to 5.1 exports).

**The gate never reads this folder.** `npm run eval:gate` lists only the files directly in `evals/baseline/`. This folder sits next to `baseline/`, not inside it, so no later change to that listing can pull these files in. They describe earlier prompts or variants, and counting them would unguard checks such as E-07, which the prompt before 5.3 got wrong in every run (`docs/decisions/ci.md`).

A file comes here in the commit that stops it being the baseline (`git mv`), or, for an experiment's runs, in the commit that records the result. The numbers are in `docs/measurements.md`, under the eval ID; this table only says what produced each file. Each export keeps the ✓ and ✗ of the checks it was graded with at the time.

Any of them can be read again, with no API call:

```zsh
npm run eval:report -- evals/archive/eval-4.8-repeat10.json
```

| File | Eval ID | What produced it |
|---|---|---|
| `eval-3.7-repeat10.json` | eval-6y4-2026-10-02T13:59:42 | Baseline from 02.10. to 25.11.2026: the prompt of Module 2, ten runs, the checks of 3.7 |
| `eval-4.8-repeat10.json` | eval-NyC-2026-11-25T12:51:55 | Baseline from 25.11. to 09.12.2026: the same prompt, E-08 without prefix, ten runs |
| `eval-5.1-repeat10.json` | eval-f37-2026-12-09T13:45:14 | Baseline from 09.12. to 14.12.2026: the same prompt, the 5.1 checks, ten runs |
| `eval-5.3-wording1-repeat10.json` | eval-nx5-2026-12-16T11:07:04 | Experiment 5.3, first wording of the number descriptions, ten runs; not adopted |
| `eval-5.3-wording2-repeat10.json` | eval-Kvb-2026-12-16T12:53:09 | Experiment 5.3, second wording, ten runs; rejected |
| `eval-5.3-diagnosis-control.json` | eval-0Do-2026-12-16T13:08:39 | 5.3 control run: the unchanged prompt on E-07, E-16, E-17 and E-21, ten runs each |
| `eval-5.3-diagnosis-a.json` | eval-KVU-2026-12-16T13:13:38 | 5.3 diagnosis run, variant A: the second wording without "never guess" |
| `eval-5.3-diagnosis-b.json` | eval-UlE-2026-12-16T13:14:18 | 5.3 diagnosis run, variant B: the second wording without the prefix rule |
| `eval-5.3-diagnosis-c.json` | eval-ta9-2026-12-16T13:26:39 | 5.3 diagnosis run, variant C: without both |
| `eval-5.3-diagnosis-m.json` | eval-V7D-2026-12-16T13:27:23 | 5.3 diagnosis run, variant M: a shorter rewrite with the prefix rule and R-08 in POLICY.md's words |
| `eval-5.3-c-repeat10.json` | eval-FMY-2026-12-16T17:03:07 | Experiment 5.3, wording C (the deciding run), ten runs; not adopted for now: E-16 `intents.other` harmed |
| `eval-5.2-repeat10.json` | eval-Fza-2026-12-14T18:24:37 | Baseline from 14.12. to 17.12.2026: the numbers sorted by prefix in code (5.2), ten runs |
| `eval-ci121-repeat10.json` | eval-7N3-2026-12-16T09:38:30 | In the baseline from 16.12. to 17.12.2026: the ten runs that showed CI #121 was a false alarm |
| `eval-ci121-red.json` | eval-Qkj-2026-12-15T23:24:56 | In the baseline from 16.12. to 17.12.2026: the red run of CI #121 (one run) |
| `eval-5.4-repeat10.json` | eval-ySh-2026-12-18T13:17:01 | Experiment 5.4: R-04 in the intents description, v1.3 for the return label, the due date in invoice_question; ten runs; not adopted (E-08 deadlineStated harmed) |
| `eval-5.4-diagnosis-control.json` | eval-nna-2026-12-19T00:28:16 | 5.4 control run: the unchanged prompt on E-08, E-12, E-16 and E-18, ten runs each |
| `eval-5.4-diagnosis-no-r04.json` | eval-G2Y-2026-12-19T00:28:55 | 5.4 diagnosis run: 5.4 without the R-04 change |
| `eval-5.4-diagnosis-no-return-label.json` | eval-25u-2026-12-19T00:29:28 | 5.4 diagnosis run: 5.4 without the return-label sentence |
| `eval-5.4-diagnosis-no-due-date.json` | eval-VxF-2026-12-19T00:30:05 | 5.4 diagnosis run: 5.4 without the due date |
| `eval-5.4-summaries-repeat10.json` | eval-bXd-2026-12-17T15:55:34 | Baseline from 17.12. to 23.12.2026: the prompt before 5.5 on claude-sonnet-5, thinking summaries on, ten runs |
| `eval-5.5-sonnet-5-6-repeat10.json` | eval-QKN-2026-12-23T14:33:04 | 5.5, choice of the model: the new prompt on claude-sonnet-5-6, ten runs; not chosen |
| `eval-5.5-opus-5-6-repeat10.json` | eval-cdt-2026-12-23T14:31:10 | Baseline from 23.12. to 26.12.2026: the prompt of 5.5 on claude-opus-5-6, 22 emails, ten runs |
