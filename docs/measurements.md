# Measurements

Every measured number, moved from CLAUDE.md on 04.12.2026, wording
unchanged. A section named in the text ("Noise and comparing runs") is a
file in docs/decisions/.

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
  in git history, since 16.12.2026 in evals/archive/), 220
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

- Baseline from 25.11.2026 to 09.12.2026: eval-NyC-2026-11-25T12:51:55
  (`--repeat 10`; in the repo from 4.8 to 5.1 as
  evals/baseline/eval-4.8-repeat10.json, since then in git history, since
  16.12.2026 in evals/archive/), 220
  results, 0 errors. Tokens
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

## Observed numbers (5.1 baseline: ten runs with the 5.1 checks, 09.12.2026)

- `npm run eval -- --repeat 10` on the unchanged extractor, with the 5.1
  checks (eval-f37-2026-12-09T13:45:14, evals/baseline/eval-5.1-repeat10.json
  until 14.12.2026, since 16.12.2026 evals/archive/),
  220 results, 0 errors, 2 min 13 s. Tokens 469,755 (429,230 prompt, 40,525
  completion). Answers with every check right: 162/220.
- Correct out of 220: schemaValid 220; intents.order_status 210,
  intents.complaint 208, intents.purchase_inquiry 220, intents.invoice_question
  220, intents.cancellation 220, intents.document_request 219, intents.spam 220,
  intents.other 218; requestedAction 210, orderNumbers 200, customerNumbers 210,
  escalationSignals 220, deadlineStated 214, deadlinePresent 220.
- Per run: field checks 302, 301, 301, 300, 302, 301, 301, 302, 300, 299
  (299–302 of 308); emails fully right 17, 16, 16, 16, 17, 16, 16, 17, 15, 16.
- Of 330 checks per run, 317 were right in all ten runs, 6 wrong in all ten and
  7 changed:
  - Wrong in all ten: E-07 orderNumbers; E-14 requestedAction (1/10 in 4.8);
    E-16 intents.complaint; E-18 intents.order_status; E-21 orderNumbers and
    customerNumbers.
  - Changed between runs: E-08 deadlineStated 8/10; E-12 intents.complaint 9/10;
    E-12 deadlineStated 6/10; E-16 intents.document_request and intents.other
    9/10 each; E-17 intents.complaint and intents.other 9/10 each (`other`
    instead of `complaint` once).
  - Guarded: intents.cancellation on E-16 and E-18; deadlinePresent on all 22
    emails, E-08 and E-12 included. E-12 orderNumbers (9/10 in 4.8) and E-18
    intents.invoice_question are 10/10 here.
- The 4.8 answers graded with the 5.1 checks in scratch (for the decision, no
  file kept): 316 of 330 guarded, 297–302 of 308 field checks per run.
  Constructed from them: run 1 with `cancellation` removed from E-16's answer
  turned the gate green with the 4.8 checks (E-16 intents was wrong in every
  baseline run anyway) and red with the 5.1 checks (E-16 intents.cancellation,
  "right in 10/10 baseline runs").

## Observed numbers (5.2 baseline: ten runs with the numbers sorted by prefix, 14.12.2026)

- `npm run eval -- --repeat 10` with the extraction stage of 5.2
  (eval-Fza-2026-12-14T18:24:37, evals/baseline/eval-5.2-repeat10.json), 220
  results, 0 errors, 2 min 11 s. Tokens 468,053 (429,230 prompt, 38,823
  completion): the prompt tokens equal 5.1's, so the model got the same input.
  Answers with every check right: 171/220.
- Run on the first version of 5.2, which sorted the numbers inside
  extractEmail; the file's provider id is therefore `extractEmail`. The
  committed version sorts in the extraction stage, after extractEmail. For the
  same model answers both return the same extraction: checked in scratch on
  the 22 stored first-run answers of the 5.1 baseline, through both versions,
  same outputs and verdicts. So this run is the 5.2 baseline
  (docs/decisions/pipeline.md).
- Predicted before the run, from the 220 stored answers of the 5.1 baseline
  sorted in scratch: E-21 orderNumbers and customerNumbers 0/10 → 10/10, no
  other answer changed. Seen: both 10/10.
- R-07 in code (15.12.2026; Code or model, docs/decisions/pipeline.md): none
  of the 220 answers gives Werbung a requested action, and every number and
  deadline they name stands verbatim in the email (checked in scratch). The
  rule changes none of them, so this run is also the baseline of the stage
  with both rules.
- Correct out of 220: schemaValid 220; intents.order_status 210,
  intents.complaint 207, intents.purchase_inquiry 220, intents.invoice_question
  220, intents.cancellation 220, intents.document_request 220, intents.spam 220,
  intents.other 219; requestedAction 212, orderNumbers 210, customerNumbers 220,
  escalationSignals 220, deadlineStated 211, deadlinePresent 220.
- Per run: field checks 303, 302, 303, 303, 305, 303, 303, 299, 304, 304
  (299–305 of 308); emails fully right 17, 16, 17, 17, 19, 17, 17, 15, 18, 18.
- Of 330 checks per run, 321 were right in all ten runs, 3 wrong in all ten and
  6 changed:
  - Wrong in all ten: E-07 orderNumbers; E-16 intents.complaint; E-18
    intents.order_status.
  - Changed between runs: E-08 deadlineStated 5/10; E-12 intents.complaint 8/10;
    E-12 deadlineStated 6/10; E-14 requestedAction 2/10; E-17 intents.complaint
    and intents.other 9/10 each (`other` instead of `complaint` once).
  - Newly guarded: E-21 orderNumbers and customerNumbers (0/10 in 5.1); E-16
    intents.document_request and intents.other (9/10 in 5.1). Every check
    guarded in 5.1 is right in all ten runs.
- Against 5.1, per check with the table (Noise and comparing runs; one-sided
  Fisher, computed): only E-21's two number checks moved far enough to count
  (0/10 → 10/10). Within chance: E-08 deadlineStated 8/10 → 5/10 (p = 0.17;
  from 8/10 a drop counts at 3/10), E-12 intents.complaint 9/10 → 8/10, E-14
  requestedAction 0/10 → 2/10, E-16 intents.document_request and intents.other
  9/10 → 10/10. The sorting touches none of these fields.

## Observed numbers (5.3 experiment: unnamed numbers, 16.12.2026)

Every run judged per check against the 21 baseline runs (the 5.2 export and
the two files of CI #121), Fisher one-sided. Exports in evals/archive/.

- Wording 1 (eval-nx5-2026-12-16T11:07:04): R-09 Stufe 2 and 3 in both number
  descriptions, the prefix rule (Stufe 1, Felix's proposal), "never guess
  what kind of number it is", "plausibly" gone. 220 results, 0 errors;
  tokens 494,130 prompt / 46,698 completion (429,230 / 40,178 in the ten runs
  of the unchanged prompt that morning). E-07 orderNumbers 10/10 (0/21).
  Worse in the direction of harm, none significant: E-17 intents.complaint
  and .other 7/10 (p = 0.087), E-21 customerNumbers 8/10 (p = 0.097;
  K-62418 in neither list 2×), E-16 intents.other 6/10, E-12
  intents.complaint 7/10, E-18 intents.invoice_question 9/10
  (`order_status` alone once; once in 4.8 too). Wrong checks per run apart
  from E-07: 5.5 against 4.3 in the baseline (permutation test chosen after
  the result, p = 0.018). Not adopted: K-62418 was in some list in all 51
  earlier runs of the same prompt (3.7, 4.8, 5.1, 5.2, CI #121's two files;
  always under orderNumbers where the model's own answer is visible, before
  5.2), so 2 of 10 counts as worse (p = 0.025).
- Wording 2 (eval-Kvb-2026-12-16T12:53:09): the last sentence of both
  descriptions without the example "order number" / "customer number".
  220 results, 0 errors; 495,670 / 47,484 tokens. E-07 10/10; worse: E-21
  customerNumbers 7/10 (p = 0.027), E-17 intents.complaint 6/10 (p = 0.027)
  and .other 5/10 (p = 0.007), E-16 intents.other 4/10 (p = 0.015); E-16
  intents.document_request 8/10 (p = 0.097). Rejected. In all five runs
  where E-21 failed (both wordings), both number lists were empty.
- Diagnosis, E-07, E-16, E-17 and E-21 only, ten runs each, 40 results and
  0 errors per run (13:08–13:27 UTC):
  | Run | Prefix rule | "never guess" | E-07 | E-21 | E-17 complaint | E-16 other | Completion tokens per email, E-16 / E-17 / E-21 |
  |---|---|---|---|---|---|---|---|
  | control, unchanged prompt (eval-0Do) | – | – | 0/10 | 10/10 | 10/10 | 8/10 | 293 / 302 / 102 |
  | A (eval-KVU) | yes | – | 10/10 | 10/10 | 7/10 | 5/10 | 375 / 372 / 247 |
  | B (eval-UlE) | – | yes | 10/10 | 10/10 | 7/10 | 3/10 | 369 / 366 / 501 |
  | C (eval-ta9) | – | – | 10/10 | 10/10 | 10/10 | 5/10 | 351 / 325 / 475 |
  | M, shorter, R-08 in POLICY's words (eval-V7D) | yes | – ("Leave out every other number") | 10/10 | 7/10 | 7/10 | 6/10 | 389 / 387 / 296 |
- Together: E-17 intents.complaint 34/50 in the wordings with the prefix rule
  or "never guess", 30/30 with neither (control, the morning's ten runs, C;
  p = 0.0002). E-21's number goes missing when the prefix rule meets a blunt
  instruction to leave numbers out (wordings 1 and 2, M); without the prefix
  rule it was there in 20 of 20 (B, C). E-16 intents.other 29/60 across the
  six new wordings, C included, against 26/31 with the unchanged prompt
  (p = 0.0008): an effect of the Stufe 2 and 3 sentences themselves. The
  control matches the baseline, so the differences come from the wording,
  not from drift.
- Deciding run, wording C (eval-FMY-2026-12-16T17:03:07): the Stufe 2 and 3
  sentences without the prefix rule and without "never guess". 220 results,
  0 errors; tokens 472,570 prompt / 50,993 completion, about 1.46 US dollars.
  E-07 orderNumbers 10/10 (0/21, better); E-21 customerNumbers 10/10.
  E-16 intents.other 4/10 against 18/21 (p = 0.015): harmed, so C is not
  adopted for now. The outcome fixed before the run: 5.4 first, since E-16's
  intents are its target, then C again against 5.4's baseline. Within
  chance: E-17 intents.complaint and .other 8/10 (20/21), E-12
  deadlineStated 7/10 (8/21), E-08 deadlineStated 8/10 (14/21), E-12
  intents.complaint 8/10 (18/21). Field checks per run 300–305 of 308. CI
  #124's single run of the unchanged prompt, half a minute earlier
  (eval-Bfd-2026-12-16T17:02:30), was green.

## Observed numbers (5.4: thinking summaries on, unchanged prompt, 17.12.2026)

extractEmail asks for the thinking as a summary (`display: "summarized"`);
the prompt is unchanged (docs/decisions/eval-harness.md, Thinking
summaries). Ten runs on Felix's Mac (eval-bXd-2026-12-17T15:55:34), judged
per check against the 21 baseline runs, Fisher one-sided.

- 220 results, 0 errors. Tokens 429,230 prompt (as in the ten runs of the
  unchanged prompt on 16.12.2026: the setting adds none) / 39,601
  completion (40,178 then). About 2 min 20 s at concurrency 4 (start
  15:55:34 UTC, file written 15:57:52); per request median 2.2 s, slowest
  6.8 s.
- No check harmed, and no guarded check wrong in any run. Better by the
  table: E-12 deadlineStated 8/10 (8/21, p = 0.035); the check has always
  swung (23/40 in 3.7 to 5.1, 1/10 on 16.12.2026), and with 330 checks
  compared one such result is expected by chance. Within chance: E-12
  intents.complaint 6/10 (18/21), E-16 intents.other 8/10 (18/21), E-17
  intents.complaint and .other 9/10 (20/21), E-08 deadlineStated 7/10
  (14/21), E-14 requestedAction 0/10 (2/21).
- Summaries in 121 of 220 answers: none in any run of E-01, E-03, E-08,
  E-10, E-15 and E-19, one in every run of E-02, E-04, E-07, E-12, E-14,
  E-16, E-17 and E-18 (adaptive thinking: the model thinks when it finds
  the email hard). 59 to 779 characters, median 247.
- What they say about the wrong checks (a summary is evidence, not proof):
  - E-16 `other` (2 runs): the return label is not among the document
    types the `intents` description lists, so `other`. In the other eight
    runs the label "belongs to" the cancellation or the complaint.
    `complaint` stands for the wrong item in all ten; no summary weighs it
    as the reason for the cancellation.
  - E-18 `order_status` (10 runs): the missing goods read as a question
    where the delivery is; some summaries doubt `invoice_question` because
    the description allows it "only" for the content or correctness of an
    invoice ("points more to payment terms than to the invoice's content").
  - E-12 `complaint` (4 runs): the demand for a credit note.
  - E-17 `other` (1 run): a refund fits no category "since there's no
    explicit complaint narrative".
- The export replaced the baseline (evals/README.md, Does every run go into
  the baseline?); the 5.2 export and the two files of CI #121 moved to
  evals/archive/. 10 runs per email, 320 of 330 checks guarded: E-12
  orderNumbers is 10/10 again (`[]` once in the 21 runs before).

## Observed numbers (5.4: R-04, return label and due date; diagnosis, 18./19.12.2026)

The change (docs/backlog.md, Reason vs. request): the `intents` description
gets R-04's test for several intents in place of "handled by different
people", the rule that a reason is no intent of its own, and R-04's
tie-breaker; `document_request` gets v1.3 (a document that only arises while
another request is handled, Felix's observation); `invoice_question` gets the
due date (Rechnungsfrage, Claude's call from the thinking summaries). Ten
runs on Felix's Mac (eval-ySh-2026-12-18T13:17:01), judged per check against
the baseline of 17.12.2026 (ten runs).

- 220 results, 0 errors. Tokens 452,330 prompt / 39,528 completion, about
  1.30 US dollars. Thinking summaries in 136 of 220 answers.
- Better: E-16 intents.complaint 6/10 (0/10, p = 0.005), E-18
  intents.order_status 9/10 (0/10, p < 0.001), E-12 intents.complaint 10/10
  (6/10, p = 0.043). E-16 intents.other 10/10 (8/10). No guarded check
  wrong.
- Harmed: E-08 deadlineStated 0/10, "Freitag" 10× (7/10, p = 0.002); E-12
  deadlineStated 0/10, "30.04." 10× (8/10, p < 0.001). E-04 kept „bis
  morgen“ 10/10. E-08 thought in no run (101 output tokens each time); E-12's
  summaries name the deadline without weighing its wording.
- On E-16 the summaries put the return label with the cancellation in every
  run; the four runs that still add `complaint` read the wrong item as a
  complaint, which the prompt doesn't define.
- Diagnosis (evals/README.md, Running an experiment, step 4), E-08, E-12,
  E-16 and E-18, ten runs each, on 19.12.2026 (eval-nna, eval-G2Y, eval-25u,
  eval-VxF; together 322,400 / 46,546 tokens, about 1.11 US dollars).
  Right out of ten:

  | Check | Baseline | 5.4 | control | no R-04 | no return label | no due date |
  |---|---|---|---|---|---|---|
  | E-08 deadlineStated | 7 | 0 | 5 | 8 | 0 | 2 |
  | E-12 deadlineStated | 8 | 0 | 2 | 2 | 1 | 3 |
  | E-16 intents.complaint | 0 | 6 | 0 | 0 | 6 | 8 |
  | E-18 intents.order_status | 0 | 9 | 0 | 0 | 8 | 5 |

  E-08 loses „bis“ with the R-04 change: kept in 2 of 30 runs with it, 20
  of 30 without (p < 0.001). E-12's loss is not 5.4's: the control dropped
  it too (2/10); with R-04 4 of 30, without 4 of 20 (p = 0.40). R-04 moves
  the targets (both 0/10 without it); the due date helps E-18 (9/10 with,
  5/10 without).
- Not adopted. The outcome fixed before the diagnosis, a deciding run
  without the change found, assumed a side sentence; the change found is
  R-04, 5.4's core, and leaving it out would keep the sentence that
  contradicts POLICY.md. The prompt never says how much of a deadline to
  quote (LABELLING.md does), and R-04 tipped that open choice. On
  19.12.2026 the step-by-step experiments end: 5.5 rewrites the whole prompt
  from POLICY.md and LABELLING.md (decisions/noise-and-comparing-runs.md,
  Specification gaps first). The five exports are in evals/archive/.

## Observed numbers (5.5: prompt caching, 23.12.2026)

- Two requests one after the other with the prompt of step 7, Sonnet 5.6,
  effort at its default (medium): eval-UYC-2026-12-23T11:09:54, Felix's Mac,
  0 errors. The first fills the cache, the second reads it.

| Email | Input | of it written to the cache | of it read from the cache | Output |
|---|---|---|---|---|
| E-01 | 3,090 | 2,931 | 0 | 170 |
| E-02 | 3,048 | 0 | 2,931 | 234 |

- So everything but the email is cached, the schema included. Both requests
  returned a thinking summary.
- The export isn't kept: two emails say nothing about the answers.

## Observed numbers (5.5 baseline: new prompt, Opus 5.6 against Sonnet 5.6, 23.12.2026)

- Two ten-run evals one after the other, Felix's Mac, both models at their default
  effort (medium), prompt caching on, 0 errors, no answer cut off:
  eval-cdt-2026-12-23T14:31:10 (Opus 5.6, the baseline since then, in
  evals/baseline/) and eval-QKN-2026-12-23T14:33:04 (Sonnet 5.6, in
  evals/archive/).

| | Opus 5.6 | Sonnet 5.6 |
|---|---|---|
| Emails right per run | 22 in every run | 21, 21, 20, 20, 21, 20, 20, 20, 20, 20 (mean 20.3) |
| Field checks right per run | 308 of 308 in every run | 306 or 307 |
| Checks right in all ten runs | 330 of 330 | 328 of 330 |
| Output tokens per email, thinking included | mean 151, highest 631 | mean 190, highest 645 |
| Cost per email without caching | 1.54 US cents | 0.81 US cents |
| Real cost of the ten runs | 0.96 US dollars | 0.57 US dollars |
| Time per email, 95% within | 4.2 s | 4.0 s |

- Sonnet's wrong checks: E-18 `intents.order_status` 0/10 (adds it), E-16
  `intents.complaint` 3/10 (adds it 7×). Both times the reason of a request is
  counted as a request of its own (R-04). Its confidence for the extra intent
  is 0.70 to 0.80; every right intent has at least 0.85.
- `requestedAction`, all 440 wordings read (Claude, 23.12.2026): no invented action
  next to a real one. Sonnet adds an empty one now and then: "beides
  bearbeiten" (E-09, 4×), "Angelegenheit klären" (E-04, 2×), "antworten" (E-03,
  1×).
- **Compared with the success criteria (step 11):** no error that is never
  acceptable in ten runs. Target 90% of emails, reached 100%. Cost 1.54 of 2 US
  cents, time 4.2 of 30 seconds. All criteria are met on the golden set.
- **What that doesn't show:** how the system does on new emails.
  - The golden set isn't unseen. Rules in POLICY.md became precise because one of
    these emails showed a gap (v1.12's sentence on refunds came from E-17), and
    the prompt was written from that POLICY.md.
  - 22 emails are few. Even if they were a random sample, 22 without an error
    would allow an error rate of up to 13% (95% confidence, 0.87²² ≈ 0.05), so
    not even the target of 90% would be proven. Ten runs don't add emails.
- Not comparable check by check with the baseline before (300 to 304 of 308): nine
  emails, the deadline comparison, the prompt and the model changed together.

## Observed numbers (5.6: actions counted in the stored answers of 5.5, 24.12.2026)

- No API call: the 440 answers of the two 5.5 evals, graded with the new check
  `requestedActionCount`.

| Labels | Opus 5.6 | Sonnet 5.6 |
|---|---|---|
| as of 23.12.2026 (E-02 with two actions) | 210 of 220 | 202 of 220 |
| as of 24.12.2026 (E-02 with one) | 220 of 220 | 212 of 220 |

- Both models gave E-02 one action in all ten runs.
- Sonnet's other eight: an empty action added in E-09 (4×), E-04 (2×) and E-03
  (1×), the seven found by reading on 23.12.2026; and E-03 once with its two
  actions joined with „und“.
- The answers came from the prompt before the three new conventions
  (decisions/prompt.md), so this tests the check, not the prompt.
- The check was removed on 25.12.2026 (decisions/eval-assertions.md).

## Observed numbers (5.6: the second annotator on E-23 to E-42, 25.12.2026)

- Agreement before reconciliation: 94.3% (132 of 140 field comparisons), with
  requestedAction compared as present or absent. In 5.5 it was 98.7%, on
  emails POLICY.md had been sharpened with.

| Field | Same label |
|---|---|
| intents | 18 of 20 |
| requestedAction, present or not | 20 of 20 |
| orderNumbers | 19 of 20 |
| customerNumbers | 20 of 20 |
| escalationSignals | 19 of 20 |
| deadlineStated | 19 of 20 |
| urgency | 17 of 20 |

- The number of actions in requestedAction: the same in 6 of 20.

## Observed numbers (5.6 baseline: Sonnet 5.6 on 42 emails, 26.12.2026)

- One ten-run eval, Felix's Mac, effort at its default (medium), prompt caching on, 0
  errors: eval-kB2-2026-12-26T18:12:08, the baseline since then, in evals/baseline/.
  The prompt is 5.5's plus the three sentences on actions (decisions/prompt.md).
- Older emails: E-01 to E-22. New: E-23 to E-42, which neither the rules nor the
  prompt had seen.

| | 22 older emails | 20 new emails |
|---|---|---|
| Emails right per run | 21, 21, 20, 20, 20, 20, 21, 21, 21, 21 (mean 20.6, 93.6%) | 18, 19, 19, 18, 18, 19, 18, 18, 18, 17 (mean 18.2, 91.0%) |
| Output tokens per email, thinking included | mean 209, highest 554 | mean 396, highest 1,317 |
| Cost per email without caching | 0.85 US cents | 1.10 US cents |
| Time per email, 95% within | 4.0 s | 5.3 s |

- Checks right in all ten runs: 622 of 630. Real cost of the ten runs: about 1.64
  US dollars; of one run in CI, calculated: about 19 US cents.
- The wrong checks:

| Check | Right | What the model answers |
|---|---|---|
| E-16 `intents.complaint` | 6/10 | adds it 4× |
| E-18 `intents.order_status` | 0/10 | adds it |
| E-23 `intents.other`, `intents.complaint` | 9/10 each | `complaint` instead of `other`, once |
| E-36 `intents.document_request` | 2/10 | leaves it out 8× |
| E-36 `intents.other` | 6/10 | adds it 4× |
| E-36 `escalationSignals` | 1/10 | no `repeat_contact` |
| E-37 `intents.other` | 3/10 | adds it 7× |

- `requestedAction`, all 420 wordings read (Claude, 26.12.2026): no invented action.
  The empty ones of 5.5 (E-03, E-04, E-09) are gone. Left out now and then: the
  new order in E-31 (1×), the order confirmation in E-36 (6×); in all ten runs the
  phone call that E-34 offers.
- **Compared with the success criteria:** all met (decisions/model.md, the result
  of 26.12.2026).
- Against 5.5's ten runs of Sonnet 5.6 on the older emails: E-16
  `intents.complaint` 6/10 instead of 3/10, E-18 unchanged, nothing worse. A
  difference of 3 in ten runs shows nothing (evals/README.md, Fisher's exact test).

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
- Scheduled runs to 15.12.2026 (Felix, off the Actions list on 16.12): 68.
  Five failed because the Anthropic balance was used up, so the eval got API
  errors; one was red on a check (CI #121, next entry); 62 green. False
  alarms: 1 in the 63 scheduled runs that gave a verdict.
- False alarm, CI #121 (scheduled, 15.12.2026, on 0695c1b,
  eval-Qkj-2026-12-15T23:24:56). Due at 03:17 UTC, started at 23:24 UTC:
  20 h 7 min late. Gate red on E-16 intents.other (10/10 in the 5.2 baseline):
  ["cancellation","complaint","other"]. Push run #120 on the same commit was
  green an hour earlier. Ten runs of the unchanged extraction stage
  (eval-7N3-2026-12-16T09:38:30, 16.12.2026, Felix's Mac): 220 results, 0
  errors; tokens 429,230 prompt (as in the 5.2 baseline: same request) and
  40,178 completion. E-16 intents.other 8/10: not harmed (from 10/10, harmed
  at 6/10 or lower; one-sided Fisher p = 0.24). Both files went into
  evals/baseline/ (eval-ci121-repeat10.json, eval-ci121-red.json): 21 runs per
  email, 319 of 330 checks guarded (321 before). Earlier baselines, same
  prompt and model: E-16 adds `other` in 3/10 (3.7), 5/10 (4.8), 1/10 (5.1),
  0/10 (5.2). At 9 in 40, ten runs without it happen about 1 time in 13, so
  the 5.2 baseline guarded the check by chance.
- Also in those ten runs: E-12 orderNumbers 9/10 (`[]` once; 10/10 in 5.2,
  9/10 in 4.8), now unguarded too. E-12 deadlineStated 1/10 ("30.04." 9×)
  against 6/10 in the 5.2 baseline: worse by the table (p = 0.029), with
  nothing changed on our side; against the four earlier baselines together
  (23/40) p = 0.008. Chance across the wobbling checks compared at once, or a
  change on Anthropic's side: ten runs can't tell. It is unguarded either way,
  so no gate verdict changes. Within chance: E-08 deadlineStated 8/10 (5/10 in
  5.2), E-14 requestedAction 0/10 (2/10), E-12 intents.complaint 10/10 (8/10),
  E-17 intents.complaint and intents.other 10/10 (9/10). Field checks per run
  301–304 of 308; emails fully right 16–18 of 22.
- False alarm, scheduled run of 18.12.2026 on 380e016
  (eval-6LG-2026-12-18T09:49:43). Gate red on E-16 intents.document_request
  (21/21 in the baseline of 16.12.2026): `["complaint", "cancellation",
  "document_request"]`. Nothing had changed since CI #126, green on the same
  commit. The same prompt gave this answer before, 1/10 in 5.1 (2/10 under
  5.3's wording 2), and 0/10 in the ten runs of 17.12.2026 (thinking
  summaries on, same prompt), so the check isn't broken. Not confirmed with
  ten runs of its own, and its export not added to the baseline (evals/
  README.md, Does every run go into the baseline?): those ten runs of
  17.12.2026 became the baseline the same day, and 5.4 changes the prompt
  for this answer (the return label, POLICY.md v1.3), so its export replaces
  the baseline again. 5.4 wasn't adopted, and the red export didn't go into the
  baseline after all: 5.5 replaced the prompt, the model and the baseline on
  23.12.2026.
- Tokens per run 42,924 input / 3,937–4,189 output, about 12.5–12.8 US cents. Eval
  step 15–17 s at concurrency 4; whole CI run 57–83 s.
- Step 5 demo (branch demo/break-prompt, deleted afterwards): removing "Do not
  include requested or promised delivery dates." from the deadlineStated
  description made E-10 answer deadlineStated "15.04." (label null), and urgency
  followed (medium, label low). Both checks were 10/10 in the baseline: gate red.
