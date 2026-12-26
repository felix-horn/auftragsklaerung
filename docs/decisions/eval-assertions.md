# Eval assertions (Module 3.6)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- Labels travel as test metadata (`metadata.labels`, generated from cases.ts at
  load time). promptfoo stores them with every result, so a stored run shows what
  it was graded against. Assertions read `context.test.metadata`;
  `context.metadata` is the provider response's metadata. The provider class gets
  the test case too but reads only the prompt: no label reaches the model.
- evals/eval/assertions/field-checks.ts (fields.ts until 09.12.2026: renamed after
  what it holds, the field checks; Felix's call): one named export per
  labelled field, loaded as `file://assertions/field-checks.ts:<field>`, each
  with `metric: <field>`. schema-valid.ts
  stays, with `metric: schemaValid`. A case passes only if all its checks pass
  (eight until 5.1, fifteen since; see below).
- Shared wrapper `fieldAssertion`: missing labels throw (ERROR: harness problem);
  an output that is not a valid extraction returns a failed result with reason
  `no valid extraction` in every field, never a throw (a throw removes the case
  from every metric's count). Pinned by evals/eval/assertions/field-checks.test.ts (31 tests
  since 5.1, no API), which runs every check as promptfooconfig.yaml wires it.
- A misspelt export name in the config (`field-checks.ts:intens`) is not caught by tsc;
  in an eval every case becomes an ERROR. Since 5.1 field-checks.test.ts fails first:
  it looks up every function the config names.
- Per-field accuracy = namedScores ÷ namedScoresCount (export JSON) or read in the
  view. Report it only from a run with 0 ERRORs; after an ERROR repeat the whole
  run instead of combining two evals. The same holds for a repeated eval.
- 22 cases: one miss moves a field's accuracy (and the case pass rate) by about
  4.5 points. Quote every number with that.
- Rule coverage: which situations each email exercises, and the situations no
  email has yet: Golden set coverage, `npm run golden:coverage`.
- The checks since Module 5.1 (09.12.2026). Why: a check wrong in every
  baseline run guards nothing. E-16's one intents check was 0/10 (the model
  adds `complaint`), so a change that also dropped `cancellation` would have
  left the gate green, and so would a dropped deadline on E-12, whose wording
  wobbles (7/10). Claude's proposal of 02.12.2026, Felix's OK; two changes to
  it on 09.12.2026 by Claude, marked below. Data for the decision: the 220
  stored answers of the 4.8 baseline, graded in scratch with the new checks.
  - `deadlinePresent` replaces the urgency check: is there a deadline, both
    sides null or both present, wording aside. The urgency check passed the
    answer through stage 2 (`deriveMessageUrgency`, R-13), which reads only
    `escalationSignals` and whether a deadline is there. Both are now checked
    directly (220/220 each in the baseline), so it could only fail when one of
    them failed. The rule stays tested by message-urgency.test.ts on all 22
    labels. The eval no longer runs stage 2, so src/2-message-urgency/ is no
    eval input any more (ci.md).
  - Change: `deadlineStated` stays the whole comparison of the field
    (presence, then wording), not a wording-only "deadlineWording" as planned.
    A wording-only check has nothing to compare on the 19 emails without a
    deadline or when the answer misses one, so it would have to pass those
    wrong answers, and it would accept answers the coarser presence check
    rejects. Kept whole, it is the finest step of wording → presence →
    urgency, and like every field check it is named after the field it
    compares.
  - `intents` becomes eight narrower checks, `intents.<type>`, one per intent
    type of the schema: right when the answer reports that type exactly as
    often as the label does, once or not at all. All eight right is the same
    as the whole list matching, duplicates included, so "emails fully right"
    did not move in that grading (15–17 of 22 per run). One function, `intent`, gets the type
    from the check's `config: { intent: … }`; promptfoo passes it as
    `context.config`. A missing or unknown type throws (ERROR). Rejected: one
    named export per type (`intentsCancellation`), which spells every check's
    name twice, once per naming style. field-checks.test.ts checks that the config
    has exactly one check per intent type.
  - Change: the config is the only list of checks. The gate and the report
    read the check names from the stored results instead of keeping lists of
    their own (gate.ts and report.ts had one each). A run graded with other
    checks than the baseline gets no verdict (gate.test.ts).
  - Counts in the new baseline (eval-5.1-repeat10.json, measurements.md):
    15 checks per email, 330 per run (was 8 and 176); 317 guarded (165 of
    176 in the 4.8 baseline). `intents.cancellation` on E-16 and E-18 and
    `deadlinePresent` on all 22 emails are guarded.
- A change to the checks gets a new ten-run baseline, run with the new checks
  (Module 5.1: eval-5.1-repeat10.json replaced eval-4.8-repeat10.json). Felix's
  call, 09.12.2026: the cost (about 1.25 USD) doesn't matter, and a clean state
  does. Rejected: re-grading the stored answers of the old baseline with the
  new checks, without a model call. Built and checked in scratch: promptfoo's
  `assertions.runAssertions` reproduced the 4.8 file byte for byte with its
  own checks. Its one advantage, the same answers before and after, matters
  only for one comparison, made in scratch for the decision above; a check
  change while the extractor and the emails stay the same is not planned, so
  the script would have run once and stayed in the repo.
- `requestedActionCount` (Module 5.6, 24.12.2026; Felix's idea): does the
  answer name as many actions as the label? `requestedAction` only sees whether
  there is one, so an action the customer didn't ask for passed next to a real
  one, although that error is never acceptable (success-criteria.md).
  - The label and the answer already hold the actions separated by semicolons
    (LABELLING.md), so counting them needs no model and no new label field.
  - Tried on the 440 stored answers of 5.5 before it was built
    (measurements.md, 5.6): it finds all seven empty actions that reading had
    found in Sonnet's answers, and one pair joined with „und“.
  - What it can't see: one action left out and another invented in the same
    answer. A person still reads the wordings of every new baseline.
  - `requestedAction` stays next to it, as `deadlinePresent` does next to
    `deadlineStated`: if the number wobbles on an email, whether there is an
    action at all is still guarded.
  - Counting needs two annotators to split actions the same way, which they
    didn't: Felix and the second annotator differed on E-02 and E-03. So
    LABELLING.md got three conventions (golden-set.md, 24.12.2026), and the
    prompt states them (prompt.md).
- `requestedActionCount` removed again, 25.12.2026, before it had run in an
  eval (Claude's call; Felix had the same doubt while labelling). On the 20
  new emails, E-23 to E-42, the two annotators name the same number of actions
  in only 6. E-25 asks about stock, material, price and delivery time: Felix
  has one action, the second annotator three, LABELLING.md read strictly gives
  four. Where two careful annotators don't agree on a number, a model's
  other number is no error.
  - Why it looked right before: it was tried on the 22 older emails, whose
    requests are few and simple (the annotators agreed on 20 of them), and the
    conventions for counting were written from two of those.
  - Rejected: more conventions on how to split. Every one is another chance to
    label wrongly, and how an action is split matters to nobody who works with
    the entry.
  - So an invented action next to a real one is found by reading again
    (`npm run eval:report`, last part). Comparing the content, not the number,
    needs a second model as judge: Module 6b.
