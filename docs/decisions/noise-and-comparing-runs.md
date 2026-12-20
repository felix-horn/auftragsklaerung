# Noise and comparing runs (Module 3.7)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- The unchanged extractor moves by chance: in the ten baseline runs a run's total
  ranged over 145–148 field comparisons and 15–17 fully right emails; in the ten runs
  of 5.1, 299–302 of 308 field checks. Never compare single runs; one
  experiment run inside that range shows nothing.
- An experiment is one eval with `--repeat 10` and 0 ERRORs, compared with the
  baseline per check (one check of one email), from `npm run eval:report` on both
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
  between two ten-run evals (the intents box of the whole-list check, before
  5.1).
- Checks at 7/10–9/10 cannot show an improvement with ten runs. Even if the
  check is right in every run after the change, it takes 20 runs per side at
  7/10, 25 at 8/10 and 50 at 9/10 (Fisher, one-sided, α = 0.05; computed
  04.12.2026, "about 25" before). Their experiments can only show harm.
- Limits: ten runs measure steadiness on these 22 emails, not accuracy on new
  ones. "Right in every run" is not "never wrong": a check that fails 1 time in
  20 comes out 10/10 in about 60% of ten-run evals. With many changing checks,
  about 1 in 20 verdicts can be chance.
- evals/report/report.ts grades nothing: it counts the pass/fail and the reasons the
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
- How an experiment runs (Module 5.3, 16.12.2026; Felix asked what 5.3
  taught): the decision rule is fixed before the run; one full ten-run eval
  of the whole change finds what moved; a guarded check that fails gets a
  closer look even when the table says not harmed; then diagnosis runs on the
  emails whose checks moved, each variant leaving out one suspect sentence,
  with a control run of the unchanged prompt next to them; a full ten-run
  eval of the chosen wording decides (evals/README.md, Running an
  experiment). Why:
  - The closer look: ten runs can't tell a check that never fails from one
    that fails 1 time in 5. In 5.3 E-21's customer number went missing in 2
    of 10 runs: against the 21 baseline runs not significant (p = 0.097),
    against all 51 earlier runs of the same prompt it was (p = 0.025), and
    the changed text explained it.
  - Diagnosis before a new wording: in 5.3 a guessed fix cost a full ten-run
    eval and made things worse; five diagnosis runs on four emails, about
    27 US cents each, found the two sentences.
  - The control run: answers to an unchanged prompt can drift (GLOSSARY.md).
    Without a control next to the variants, a difference from a baseline run
    days earlier could be either.
  - No best of many wordings: every extra wording tried on the same 22
    emails makes it likelier that one scores well by chance, and tunes the
    prompt to the golden set.
- Runs of an earlier prompt are context, not baseline (5.3): once the prompt
  changes, a check's history under the old prompt says how it behaved then.
  Exports that leave evals/baseline/ are kept in evals/archive/ (ci.md).
- Specification gaps first (Module 5.4, 19.12.2026; Felix's proposal after
  5.3 and 5.4 each paused for a side effect on another rule, Claude's call
  on the research). A failure is a specification failure when the prompt
  doesn't state what POLICY.md or LABELLING.md decides, or contradicts it,
  and a generalization failure when the prompt states it and the model still
  fails (Shankar and Husain, Evals for AI Engineers: the gulfs of
  specification and generalization). Specification failures are fixed by
  writing the rules into the prompt, all of them in one change; experiments
  (evals/README.md, Running an experiment) are for generalization failures.
  Step 5.5 rewrites the system prompt and every description from POLICY.md
  and LABELLING.md, each rule in one place, in general words, never their
  examples; the policy owner reviews the text against POLICY.md; one ten-run
  eval makes the new baseline; then error analysis (GLOSSARY.md) classes and
  counts what still fails, ranked by what it breaks downstream. Why:
  - The prompt dates from Module 2, before POLICY.md, so most failing checks
    were specification failures. One experiment per rule is slow, and each
    change tipped another field the prompt left open: wording C of 5.3 moved
    E-16's `other` (the return label, which the prompt doesn't place), and
    R-04 in 5.4 cost E-08 its „bis“ (how much of a deadline to quote is in
    LABELLING.md, not in the prompt; measurements.md, 5.4).
  - Changing one factor at a time can't detect interactions between factors;
    a factorial design can, but six descriptions at two settings each are 64
    combinations. Closing the gaps needs no order: the target is POLICY.md,
    not a score.
  - The old baseline isn't the standard for the rewrite: that prompt
    contradicts POLICY.md in places, so an answer it gets right can be right
    for the wrong reason. The rewrite's adoption rule is fixed with its text.
  - Rejected: going on with one experiment per rule (Module 5's plan from
    14.12.2026, Claude's); and, for 5.4, splitting R-04 further to find a
    sentence that doesn't tip E-08, which would choose POLICY.md sentences by
    their side effect on one email while the next change could tip it again.
