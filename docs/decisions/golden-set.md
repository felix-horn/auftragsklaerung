# Golden set (Module 3.3)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- 22 cases in evals/golden/cases.ts, labelled from docs/POLICY.md alone.
- Second annotator: Gemini in AI Studio (model gemini-pro-latest, which
  pointed to gemini-3.1-pro-preview at the time; thinking level high), fresh
  session, given only POLICY.md (v1.2), LABELLING.md and the email texts.
  Agreement with the human annotator before reconciliation: 96.1% (148/154
  field comparisons); intents 19/22, requestedAction 21/22 (compared present
  vs null), orderNumbers 21/22, customerNumbers 21/22, escalationSignals,
  deadlineStated and urgency 22/22. After reconciliation it is 100% by
  construction and says nothing.
- The second annotator's material, byte for byte as downloaded:
  docs/second-annotator-3.3-prompt.md (the prompt, with the 22 email texts;
  POLICY.md and LABELLING.md were attached as files) and
  docs/second-annotator-3.3-answer.json (Gemini's answer, saved by AI Studio
  as "ai_studio_code (1).txt"). Checked 08.10.2026: the 22 texts are
  identical to evals/golden/cases.ts (E-08's differs since 25.11.2026), and the answer agrees with today's labels
  in 154/154 field comparisons (requestedAction present vs null), because all
  six differences below were resolved toward its reading. Documentation only:
  nothing reads them, and they never become prompt material (golden texts
  and answers; see Deferred design questions, POLICY.md's examples). When
  the step repeats (when the golden set grows, Module 6 onward), reuse this
  prompt with the golden set of that time, so the new agreement number
  compares with this one.
- The six fields that differed, each resolved by Felix in 3.3 toward the second
  annotator's reading:
  - decided by POLICY.md word for word: E-04 orderNumbers (an invoice number is
    not an order number, R-09), E-08 customerNumbers (the unprefixed "Kundennummer
    66017" is extracted as written, R-09 Stufe 2), E-11 requestedAction ("Können
    Sie mir dazu bitte Auskunft geben?" is a request, R-06);
  - judgment calls: E-02 intents → complaint (first label other), E-17 intents →
    complaint (first label other; Reklamation includes demanding an Erstattung),
    E-16 intents → cancellation only (first label also document_request; led to
    POLICY v1.3, which now decides it word for word).
    A model miss on the first three is a model error; on a judgment call it may be
    a blur case, where the policy leaves room.
- Every difference was resolved against POLICY.md. One of them (E-16) led
  to a policy clarification (v1.3). v1.2, the Kaufanfrage rename, came
  earlier, from reviewing LABELLING.md.
- The second annotator marked E-12 as uncertain: the demanded Gutschrift
  reads like Reklamation, but Reklamation excludes complaints about an
  invoice. Both annotators labelled `invoice_question`. Likely blur case in
  3.6. 3.7: the model added `complaint` in 3 of 10 runs.
- Expected baseline failures, written down before the first run on this
  set so that 3.6 can tell expected from surprising ones.
  Seen in earlier runs: E-14 invents a requestedAction (label: null);
  E-16 and E-17 add `other` as a hedge.
  Possible under the policy, not yet seen: E-16 adds `complaint` or
  `document_request` and E-18 adds `order_status` (labels: one intent each;
  R-04, POLICY v1.3); E-07 puts the bare 78432 into an array (label: both
  empty, R-09 step 3); E-21 puts K-62418 into orderNumbers because the
  customer calls it "Bestellnummer" (label: customerNumbers, R-09 step 1).
- Seen in the first runs (29.09 and the 01.10 baseline), documented after the
  predictions above and without changing them:
  - In both runs: E-14 invents a requestedAction; E-16 adds `complaint`; E-18
    adds `order_status`; E-07 puts 78432 into orderNumbers; E-21 puts K-62418
    into orderNumbers instead of customerNumbers.
  - Not seen in either run: `other` as a hedge (E-16, E-17); a wrong intent in
    E-12.
  - 01.10 only: E-12 returns no order number (label A-48120).
  - 29.09 only: E-08 quotes "Freitag", E-12 "30.04." (labels "bis Freitag", "bis
    zum 30.04." per LABELLING.md); the containment rule counts both as wrong.
  - The texts of E-07, E-14, E-16 and E-18 appear as examples in POLICY.md,
    E-21's wording nearly so. The model never sees POLICY.md; it fails where a
    policy rule is not stated in the prompt.
  - Blur: of the six fields disputed in 3.3, only E-16 `intents` is missed, and
    POLICY v1.3 (R-04's example) now decides it word for word. No miss is a blur
    case.
- E-08's text changed on 25.11.2026 (4.8): „Bestellung A-52880“ → „Bestellung
  52880“, so an order number without prefix that the customer calls an order
  (R-09 Stufe 2) has an email; the alternative, a new E-23, was dropped
  (Golden set coverage). `textChanges` in cases.ts documents the change; the ID
  stays. Relabelled by Felix against v1.9: orderNumbers „52880“, every other
  label as before. Documentation before that date describes the old text: the 3.3
  second annotator, the 3.7 ten runs, CI runs until then.
- Seen in the 3.7 ten runs (eval-6y4), documented after the predictions above:
  - Wrong in all ten: E-07 orderNumbers `["78432"]`; E-14 requestedAction
    invented; E-16 intents (adds `complaint`; also `other` in 3); E-18 intents
    (adds `order_status`); E-21 K-62418 in orderNumbers, customerNumbers empty.
  - Changed between runs: E-08 deadlineStated 8/10 ("Freitag" 2×); E-12 intents
    7/10 (adds `complaint` 3×); E-12 orderNumbers 8/10 (`[]` 2×); E-12
    deadlineStated 4/10 ("30.04." 6×); E-17 intents 8/10 (`other` instead of
    `complaint` 2×).
  - First seen in 3.7: `other` as a hedge (E-16, E-17) and a wrong intent in E-12,
    both not seen in the first runs.
  - Of the six fields disputed in 3.3, E-16 and E-17 intents are missed (E-17 is
    one of the judgment calls); E-02, E-04, E-08 and E-11 were right in all ten
    runs. E-12, which the second annotator marked uncertain, adds `complaint`.
- situations.ts renamed to policy-situations.ts, its export to
  `policySituations` (11.12.2026, Felix's idea, Claude's suggestion of the
  name): the old name didn't say where the situations come from. The term
  "situation" stays: the `exercises` texts, the coverage output and the docs
  use it, and it is now in docs/GLOSSARY.md. The script keeps its name,
  golden-coverage.ts (`npm run golden:coverage`; Felix proposed
  policy-situations-coverage): it also lists the intents and urgency the
  labels give, which are no situations, and the file name follows the npm
  script, whose `golden:` prefix groups it with `golden:check`.
- Module 5.5, 22.12.2026 (step 4 of docs/eval-driven-development.md):
  - Seven situations had no email: six of the list, and a customer who asks
    about two orders on purpose (R-08), added to the list. Six existing emails
    now carry them: E-01, E-03, E-04, E-19, E-21 and E-22 (`textChanges`).
    Now and not in Module 6 (Claude's call): the prompt of step 7 states these
    rules, and without an email nothing would measure them; the baseline is
    made again in step 11 anyway.
  - POLICY.md v1.12: its examples are invented now. Until then 26 quotes
    stood word for word in 15 golden emails, so the second annotator could
    look answers up, probably in 3.3 too (Claude's finding, Felix's OK). The rules
    stated twice are cut (Felix's observation on R-01 and R-06).
  - Felix labelled the six emails anew; then a second annotator labelled all
    22: Gemini Helium in AI Studio, fresh session, given only POLICY.md
    v1.12, LABELLING.md and docs/second-annotator-5.5-prompt.md (the prompt of
    3.3 with today's texts); its answer:
    docs/second-annotator-5.5-answer.json. Agreement before reconciliation:
    98.7% (152/154); escalationSignals and urgency 21/22, every other field
    22/22. Not comparable with 3.3's 96.1%: other texts, examples and model.
  - Both differences are one decision, E-21: buying elsewhere in future is a
    threat to end the business relationship (R-10), so `threat_to_cancel` and
    high. Felix resolved it toward the second annotator's reading.
  - The second annotator marked two emails as uncertain. E-17, a refund
    demanded without a word on whether the goods were delivered, was a gap:
    Reklamation now says so (v1.12, Felix's OK), label unchanged. E-18 is
    decided by R-04.
- Module 5.5, 23.12.2026: the list of situations completed (Felix's
  questions: is it up to date with POLICY.md, and does it have to cover
  LABELLING.md and the system prompt?).
  - It wasn't up to date: v1.12's sentence on refunds had no situation. And
    the list had only ever covered Begriffe and R-01 to R-13, never the
    section Kategorien, although that decides most of `intents`. 12
    situations added from it; the two on questioned invoices moved there from
    R-05, which doesn't mention a due date.
  - LABELLING.md: yes, for what a check can see, because the labels are
    written by its conventions. Three situations added. Not the wording of
    requestedAction: no check compares it.
  - The system prompt: no. It is what the eval tests; a situation taken from
    it could never show that it forgot a rule.
  - So policy-situations.ts is situations.ts again. The reason for the old
    rename (11.12.2026, the name didn't say where the situations come from)
    is met by the brackets, which now name one of two documents.
  - 12 of the 15 new situations had an email. The other three went into E-08
    (only part of an order cancelled), E-09 (a replacement demanded) and E-15
    (a number that appears twice), relabelled by Felix against v1.12, then by
    Gemini Helium with the instructions of 22.12.2026
    (docs/second-annotator-5.5-answer-changed-emails.json). The seven fields
    agree in all three emails (21/21; requestedAction compared as in the eval,
    present or not).
  - The policy test's copy of E-08's labels follows. Its expected result
    stays: R-17 speaks of the category Stornierung, whole or in part.
- POLICY.md v1.13, 23.12.2026: an action need not be a request of its own
  (R-06). Felix had labelled E-08 without the confirmation the customer asks
  for, because a return label (E-16) counts as part of the cancellation. Both
  labels already treated the two alike: no request of its own in `intents`, an
  action of its own in requestedAction. POLICY.md said only the first half.
  E-08 corrected by Felix, E-16 unchanged, both rechecked against v1.13; Gemini
  had recorded both actions as well. New situation: something demanded that
  belongs to another request (E-08, E-16), so 64 in all.
- What counts as one action, 24.12.2026 (Module 5.6). The new check
  `requestedActionCount` compares how many actions `requestedAction` names, so
  LABELLING.md has to say how to split them. Three conventions, Claude's
  proposals, decided by Felix:
  - What can be dealt with on its own is an action of its own, not joined with
    „und“ (23.12.2026). E-03: Felix had two, the second annotator joined them.
  - The same request about several orders, invoices or articles stays one
    action (24.12.2026). Read literally, the first convention made E-01 two
    actions, one per order. The numbers stand in `orderNumbers` anyway, so
    nothing is lost; both annotators and all 20 model answers had one.
  - A request that adds nothing to what is already asked for, such as to deal
    with it or to reply, is no action (24.12.2026; the version of 23.12. named
    only requests that sum up, which E-03's "Please reply by 14 March"
    doesn't). If it is all the customer asks for, it is the action. A
    confirmation the customer asks for stays an action, as before.
  - E-02 relabelled by Felix: one action instead of two, "Reklamation
    bearbeiten" goes. „die ich reklamieren möchte“ doesn't ask us for a second
    one; `intents` records the complaint. The second annotator and all 20 model
    answers had only the first action, but the reason is R-06, not their
    answers. The other 21 labels already fit the three conventions.
  - Three new situations, 67 in all; each has an email (E-01, E-03, E-04,
    E-09). The policyVersion of the cases stays: POLICY.md didn't change.
  - 25.12.2026: the first two conventions and the three situations are gone
    again with the check (eval-assertions.md). The third stays: it keeps
    empty actions out. E-02's label stays too, since R-06 decides it.

## New emails (Module 5.6, 24.12.2026)

The 22 emails can't say how good the system is on others: POLICY.md, LABELLING.md
and the prompt became precise partly because of them. So 20 emails that none of
the three has seen join the golden set, E-23 to E-42. Design: Claude's call;
Felix approved the description of the business, what is left out and the
subject line.

- Written by Gemini (Gemini Helium, Max mode, in AI Studio, new session), given
  only docs/email-writer-5.6-prompt.md: the business, who writes to it, the
  forms of its numbers. No category, no rule, no existing email. Not by Claude,
  the model under test, and not by Felix, who knows the rules by heart: emails
  written from the rules would only show the rules back.
- The prompt of the extraction was frozen before they were written (commit
  "Count the actions in requestedAction") and stays so until they have run. If
  labelling shows a gap in POLICY.md, the rule is added, the prompt changes
  after the run.
- Left out: automatic replies, mail from our suppliers, private persons and
  emails that only say thank you. All four are in Bekannte Lücken, so nobody
  could label them. The result holds for mail that POLICY.md covers.
- The subject is the first line of the text („Betreff: …“). The 22 older emails
  have none, but customers put order numbers there. No code change; Module 7's
  webhook gets the subject as a field of its own and has to put it in front.
- 40 written, 20 drawn, 20 in reserve. Once errors on the drawn 20 are fixed,
  those are no longer new; the reserve can then show whether a fix holds on
  other emails. It costs nothing until it is labelled. Nobody has read it: the
  whole answer is packed (docs/email-writer-5.6-answer.txt.gz).
- The draw: the SHA-256 of each email's text (from „Betreff:“ to its last
  character, UTF-8), sorted ascending; the first 20 are E-23 to E-42 in that
  order. Nobody can steer it, and anyone can repeat it. An email that falls
  into a known gap after all is counted, dropped and replaced by the next in
  that order.
- What to keep in mind: Gemini's emails vary less than asked for. The shortest
  has 56 words, subject and signature included, although one-liners were asked
  for, and only one of the 40 quotes an older email. Real mail is rougher.
- 20 emails find errors, they don't prove the target of 90%: a cause that
  affects one email in ten shows up with a probability of 88%, but even 20 of
  20 right only show that at least 86% of such emails come out right (95%
  confidence).

### Labelling them (25.12.2026)

- Felix labelled first, from POLICY.md v1.13 and LABELLING.md, before any
  model of ours had seen the emails. Then the second annotator: Gemini Helium,
  Max mode, in a new AI Studio session, not the one that wrote the emails,
  given POLICY.md, LABELLING.md and docs/second-annotator-5.6-prompt.md (the
  instructions of 5.5); its answer: docs/second-annotator-5.6-answer.json.
- Agreement before reconciliation: 94.3% (measurements.md). The differences,
  outside the number of actions, lie in four emails; each decided by Felix on
  Claude's recommendation:
  - E-31 intents: `complaint` and `purchase_inquiry` (Felix: cancellation and
    purchase_inquiry; Gemini: complaint). A credit for goods delivered is a
    Reklamation by Kategorien, although the customer ordered the wrong size.
    „würden wir im gleichen Zug neu bestellen“ is a politely worded wish to
    buy (Felix).
  - E-33 deadlineStated: „bis heute Nachmittag“, urgency medium (Gemini's). The
    polite form counts (R-06).
  - E-36 orderNumbers: 450019284 (Gemini's). The customer's own number, but
    named „unsere Bestellung“ (R-09 Stufe 2). The ERP stage reports it as no
    valid order number.
  - E-36 escalationSignals: `repeat_contact`, urgency medium (Felix's): ordered
    on 06.10., no answer, „noch einmal darauf hinweisen“ (R-10).
  - E-38 intents without `document_request` (Gemini's): certificates for goods
    not ordered yet belong to the offer (Kategorien). Its urgency was a slip:
    with the deadline Felix had entered, R-13 gives medium.
- POLICY.md decided all of them, so it stays at v1.13. Gemini marked six
  emails as uncertain (E-23, E-24, E-30, E-31, E-36, E-42); in E-23, E-24, E-30
  and E-42 both annotators had the same labels.
- Seven of Felix's requestedAction wordings corrected (Claude's proposal):
  „Rückmeldung geben“ out where the customer asks for something else (E-27,
  E-30, E-31, E-33), an action the email asks for added (E-23, E-27), one it
  doesn't ask for removed (E-32, „Reklamation prüfen“), a typo (E-36).
- Nine situations nobody had listed, 73 in all: goods to go back although
  nothing is wrong with them (E-31), technical advice before buying (E-25,
  E-37), an order placed in the email itself (E-41), a cash discount after its
  date (E-33), a matter around a delivery that fits no other category (E-23),
  a prefixed number with no or another name (E-28, E-31), the customer's own
  order number (E-36), a delivery note or reference number (E-23, E-32, E-38,
  E-42), a deadline the customer has to meet himself (E-24).
- What the 20 don't contain: Werbung, a Stornierung and any signal of the top
  urgency tier. The draw decided that. So they say nothing about these three;
  only the 22 older emails do.

### What their first run decides (fixed 26.12.2026, before any run)

- The result on E-23 to E-42 is reported on its own, never added to the 22 older
  emails: those shaped the rules, these didn't.
- On average at least 18 of the 20 are right in every field: the target
  of 90% (success-criteria.md) is reached on new emails, as far as 20 can show.
  Fewer: it is missed, and that number is the one we quote from then on.
- An error that is never acceptable comes first in the error analysis, whatever
  the average.
- Which model runs, and what its result decides: model.md, Sonnet 5.6 first.
- The result, 26.12.2026: 18.2 of 20 on average (91.0%), the target is reached, as far
  as 20 can show. No error that is never acceptable. The errors sit in E-36, E-37
  and once in E-23 (measurements.md, 5.6 baseline).
