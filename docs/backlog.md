# Backlog

Moved from CLAUDE.md on 04.12.2026, wording unchanged: experiments not
run yet, and design questions left for a later module. A section named in
the text is a file in docs/decisions/; CLAUDE.md, "Where things are", lists
the exceptions.

## Open experiments

**Status 23.12.2026:** the baseline of 5.5 gets every check of the golden set right in
all ten runs, so no experiment can show an improvement on it, only harm. The
rewrite of 5.5 took in Unnamed numbers, Reason vs. request, Deadline extent,
Sender premise, Null example and Prompt in line with POLICY.md. The others need
emails on which the system still fails (measurements.md, 5.5). What follows is
the state before 5.5.

Each changes one thing and is judged per check against the current baseline
in evals/baseline/ (Noise and comparing runs): since 17.12.2026 the ten runs
with thinking summaries (5.4); from 14.12.2026 the 5.2 ten runs, from
16.12.2026 with the two files of a false alarm added, 21 runs in all (before
them 5.1, 4.8 and 3.7). Each target's count says which baseline
it comes from. Module 5 of the roadmap ran two of them, Unnamed numbers (5.3)
and Reason vs. request (5.4); each paused for a side effect on a rule the
prompt leaves open. Since 19.12.2026 (Felix's proposal; decisions/
noise-and-comparing-runs.md, Specification gaps first) step 5.5 rewrites the
whole prompt from POLICY.md and LABELLING.md in one change. It takes in
Unnamed numbers, Reason vs. request, Deadline extent, Sender premise, Null
example and Prompt in line with POLICY.md, below; what still fails after it
gets error analysis before any experiment. The others wait for the larger
golden set (Module 6 onward). Prefix assignment, here until 5.2, was done in 5.2 as a fix in code,
not an experiment: the extraction stage sorts the extractor's numbers by
prefix (Pipeline; measurements.md, 5.2 baseline).

- Sender premise: remove the claim in DEFAULT_SYSTEM that all senders are
  customers. Target: E-19 (all checks 10/10): only harm can be shown.
- Field rename: `requestedAction` → `requestStated`. Target: E-14
  (requestedAction 0/10).
- Null example: the `requestedAction` description gives "pure venting" as its
  null example; E-14 is a calm factual complaint. Replace the example. Target:
  E-14 (0/10). Run separately from the rename.
- Injection line: run with and without the embedded-instruction rule in
  DEFAULT_SYSTEM. Target: E-17 (intents 8/10, `other` instead of `complaint` 2×):
  only harm can be shown.
- Confidence threshold: move the 0.5 cut from schema prose into code. Checked
  in 3.7 on the stored baseline answers (no API): no cut-off separates right from
  wrong intents. Dropping intents below 0.6 gives 197 of 220 intents right
  (baseline 195, within noise); from 0.65 on, answers are left with no intent at
  all (R-04), from 0.8 on every E-17 and E-18 answer. Not run; reconsider when the
  golden set has more emails with wrong intents.
- Prompt language: German DEFAULT_SYSTEM against the English one. Whole set.
- Prefix assignment: run `assignIdentifiersByPrefix` on the model's numbers inside
  extractEmail. Target: E-21 (orderNumbers and customerNumbers 0/10). It can only
  fix Stufe 1 errors.
- Reason vs. request (R-04), Module 5.4: say in the `intents` description that
  a fact which only explains another request is not an intent of its own, and
  replace its test for several intents, "separate requests that would be
  handled by different people", with R-04's: several intents only when the one
  reply must cover independent points (POLICY.md, Kontext: one team, one
  reply). Replaced, not added next to it, or the run measures a prompt that
  contradicts itself (roadmap, Module 5). Targets: E-16 (adds complaint;
  intents 0/10 in 3.7, also adds `other` in 3), E-18 (adds order_status; 0/10).
  In the 5.2 baseline: E-16 `intents.complaint` 0/10, E-18
  `intents.order_status` 0/10; `intents.cancellation` and `intents.other`
  10/10 on both, so guarded. Since 16.12.2026 E-16 `intents.other` is not:
  18/21 after the false alarm of 15.12.2026 (measurements.md, CI).
  18.12.2026, with v1.3 for the return label and the due date in
  `invoice_question`: E-16 complaint 6/10, E-18 order_status 9/10, but E-08
  lost „bis“ in its deadline (0/10), which diagnosis runs traced to R-04.
  Not adopted; into the rewrite of 5.5 (measurements.md, 5.4).
- Unnamed numbers (R-09 Stufe 2 and 3), Module 5.3: say in the number
  descriptions that a number without a prefix goes into the list the customer
  names it for, and into neither list when the customer names it as neither.
  Drop "plausibly" ("All customer numbers plausibly identifying the sender"),
  which invites guessing. Target: E-07 (orderNumbers 0/10 in 3.7 and in 5.2).
  E-08's unprefixed „52880“ and „66017“ (Stufe 2) are guarded in 5.2 and can
  only show harm. 16.12.2026: two wordings not adopted; five diagnosis runs
  on four emails found the two sentences behind E-21's lost number and
  E-17's `other` (the prefix rule, "never guess"). The deciding run of
  variant C, without both, fixed E-07 (10/10) but harmed E-16
  intents.other (4/10 against 18/21). Paused: 5.4 first, since E-16's
  intents are its target; then C again against 5.4's baseline
  (measurements.md, 5.3). 19.12.2026: no second run; C's rules go into the
  rewrite of 5.5. C's wording, unchanged for the second run:
  - orderNumbers: "The order numbers this email is about. Empty array if
    none is present. Exactly one entry if the email refers unambiguously to
    a single order. Multiple entries only if it is genuinely unclear which
    order the customer means; then include all of them rather than choosing
    one. Do not include order numbers mentioned merely as background context
    when the actual subject is clear. A number without the prefix 'A-' or
    'K-' is an order number only if the customer explicitly calls it an
    order or an order number (Auftrag, Bestellung, Auftragsnummer,
    Bestellnummer, or an abbreviation of one of these); copy it exactly as
    written. Leave out any other number without such a prefix, whether the
    customer calls it something else (an invoice number, for example) or
    gives it no name, even if it could be an order number."
  - customerNumbers: "The customer numbers in this email. Empty array if
    none is present. A number without the prefix 'A-' or 'K-' is a customer
    number only if the customer explicitly calls it a customer number
    (Kundennummer, or an abbreviation of it); copy it exactly as written.
    Leave out any other number without such a prefix, whether the customer
    calls it something else (an invoice number, for example) or gives it no
    name, even if it could be a customer number."
- Deadline extent: say in the `deadlineStated` description to quote the time
  together with the word that introduces it ("bis", "spätestens"). Targets:
  E-12 (deadlineStated 6/10 in the 5.2 baseline, "30.04." 4×; 4/10 in 3.7;
  1/10 in the ten runs of 16.12.2026) and E-08 (5/10, "Freitag" 5×; 8/10 in
  5.1 and on 16.12.2026). From 5/10 or 6/10, an improvement
  counts only at 10/10 (Fisher, one-sided, computed 14.12.2026).
  19.12.2026: into the rewrite of 5.5. It is LABELLING.md's convention for
  `deadlineStated`, so a specification gap, and 5.4 showed what leaving it
  open costs (E-08 0/10 after R-04).
- Prompt in line with POLICY.md, Module 5.5 (Felix's observation, Claude's
  comparison rule by rule, Felix's approval, 14.12.2026): the schema
  descriptions date from Module 2, before POLICY.md. One change, in general
  words from POLICY.md, never its examples (Deferred design questions, last
  entry): the system prompt's claims about senders (R-03: prospects and
  vendors write too; a purchase inquiry may come from a first contact);
  definitions for order_status (a missing delivery counts), complaint (a
  demand for a replacement, a credit note or a refund counts; an invoice
  dispute doesn't) and purchase_inquiry (prices, conditions, an
  Angebotsanfrage); invoice_question with the due date and a corrected
  invoice (R-05); document_request without documents that only arise while
  another request is handled (v1.3); cancellation of part of an order, and
  that a threatened cancellation is none (R-11, also for `threat_to_cancel`);
  requestedAction from a request, a question or a stated expectation, null
  when only facts are told (R-06); a deadline that has passed stays a deadline
  (R-12). R-07 is code since 5.2 and stays out of the prompt. Takes in two
  former entries: Sender premise (target E-19, all checks
  10/10, only harm could be shown) and Null example ("pure venting" as the
  null example; target E-14, requestedAction 2/10 in 5.2). Justified by
  POLICY.md, not by an expected gain: adopted unless a check gets
  significantly worse; if one does, the change is split to find the sentence.
  Golden emails it touches: E-03, E-14, E-16 (document_request 9/10 in 5.1),
  E-17 (complaint 9/10), E-18, E-19. Also R-08 (Felix, 16.12.2026): the
  orderNumbers sentences "Exactly one entry … Multiple entries only if it is
  genuinely unclear …" leave out an order the customer asks about on purpose
  next to another; R-08 records every order the request is about. No golden
  email has that situation, so only harm can be measured. Felix preferred to
  wait for the larger golden set; Claude's call: 5.5, which exists for such
  sentences. A replacement in R-08's general words was run once, inside
  variant M of 5.3 (measurements.md). 19.12.2026: becomes the rewrite of the
  whole prompt, system prompt and every description, from POLICY.md and
  LABELLING.md. It also takes in Reason vs. request (with v1.3 and the due
  date), the rules of Unnamed numbers (C) and Deadline extent. The rule above,
  adopted unless a check gets significantly worse, no longer fits: the old
  prompt contradicts POLICY.md, so its baseline isn't the standard. The
  adoption rule is fixed with the text (decisions/noise-and-comparing-runs.md,
  Specification gaps first).

## Deferred design questions

- E-02's label for `requestedAction` (23.12.2026): "fehlende Dichtung zu
  Bestellung zuordnen; Reklamation bearbeiten". The second annotator and all 20
  answers of both models record only the first action. Does "die ich reklamieren
  möchte" ask for the second (R-06)? Felix decides with the next change of the
  golden set: a changed label needs a new baseline, and no check compares the
  wording.
- A check wrong in every baseline run guards nothing (4.8, when the planned
  "end-to-end eval" became the policy test), and a wobbling check hides a
  break the same way. Since 5.1 (09.12.2026) the cases found then are covered
  by coarser and narrower checks (GLOSSARY.md): `intents.cancellation` on E-16
  and E-18 and `deadlinePresent` on E-08 and E-12 are guarded
  (docs/decisions/eval-assertions.md), and since 5.2 E-21's number checks.
  Still open: the checks that are not guarded (11 since 16.12.2026,
  evals/README.md) show a break only in the ten-run comparison, for
  example worse deadline wording on E-12 or `other` added more often on E-16.
  The larger golden set (Module 6 onward) spreads each rule over more emails.
- ESLint for code quality (4.9; Felix asked that it be documented): planned for
  Module 8, when React brings the hook rules. typescript-eslint with typed
  rules (for example `no-floating-promises`: a missing `await`, and the
  pipeline is async throughout), eslint-plugin-react-hooks, and
  eslint-config-prettier, which switches off every ESLint rule that could
  contradict Prettier; formatting stays with Prettier (Conventions). A CI
  step next to the formatting check. Not planned: commitlint and husky (the
  commit style here isn't Conventional Commits, and nothing breaks without
  them).
- Node 26 and Temporal: Node 26.0.0 (05.05.2026) enables `Temporal` by
  default; Node 26 became LTS on 28.10.2026 (26.13.0); Node 24 has been in
  maintenance since 20.10.2026, end of life 30.04.2028 (checked 02.12.2026:
  nodejs.org release post for 26.0.0, release coverage for the LTS dates).
  With Node 26, toCalendarDateInGermany (src/scripts/utils/calendar-date.ts) could use
  `Temporal.Instant.fromEpochMilliseconds(instant.getTime())
  .toZonedDateTimeISO("Europe/Berlin").toPlainDate().toString()`, and the
  entry point `Temporal.Now.plainDateISO("Europe/Berlin").toString()`;
  not tried yet. Switching means Node 26 in .github/workflows/ci.yml, on
  Felix's Mac and in README.md's requirements, its own commit.

- The ERP client before a real ERP: a timeout per deployment if a real ERP
  needs more than 5 s (then a second variable in config.ts, with its
  reason); retries with backoff for `unreachable` (Module 7); where
  problem lines are stored and for how long, since a customer lookup's
  line holds the sender address (Module 9).
- apps/ and packages/ at the top, as in the monorepo of Felix's earlier
  work project (Felix's proposal in 4.5; deferred to Module 8 on Claude's
  recommendation). Target
  layout once the Next.js approval queue exists: apps/web/ (Module 8),
  apps/erp-mock/ (today's mock-erp/), packages/pipeline/ (today's src/,
  its folders unchanged; whether src/scripts/ stays in the package
  or becomes scripts of an app is decided then), contracts/ and evals/
  stay at the top. Why not now: src/ is imported by
  evals/, tests/ and later the web app, so in that layout it is a
  package, not an app (moving it to apps/ now means moving it again in
  Module 8); with one package.json and one tsconfig, apps/ would only name
  folders, not keep them apart as that project's workspaces do; and today there
  is one app of ours. Taken already in 4.5: each side generates its own
  code from contracts/ (mock-erp/generated/). Whether to add workspaces is
  decided with the move. 16 files outside src/ reference it (imports,
  scripts, orval.config.ts, CI, .prettierignore, the promptfoo provider),
  plus CLAUDE.md, README.md and docs/GLOSSARY.md (counted 04.12.2026,
  after src/'s folders; the glossary was in docs/EXPLANATIONS.md then).

- `other` used as a hedge (E-16, E-17): sharpen prose, remove the enum value,
  or require a justification field. After 3.6. Seen in 3.7: E-16 adds `other` in 3
  of 10 runs; E-17 answers `other` instead of `complaint` in 2 of 10. 5.3:
  both grow when the number descriptions change (measurements.md, 5.3).
- Confidence as a review mark in the approval queue (Module 8): in the 3.7
  baseline every intent reported at 0.85 or higher was right and all 28 wrong ones
  were at 0.80 or lower, but 18 right reports (E-17, E-18) were below 0.85 too.
  The 0.85 line was read off the same data, so on new emails it is too
  optimistic. Whether the queue shows such a mark is Felix's decision there.
- Split "does this belong in the queue" from "what does the customer want"
  into two fields. After 3.6.
- Scheduled eval run: built in 3.8 (CI). Why: the push gate only answers "did my
  change break the known cases?". It cannot catch provider-side changes without a
  code change: an alias repointed to a new model, or infrastructure bugs behind a
  pinned model ID (precedent: Anthropic's Aug–Sep 2025 incident degraded API output
  without a model version change). Related check: all model IDs are pinned; no
  Gemini `-latest` or `-preview` IDs, and no pre-4.6 dateless Claude aliases such as
  `claude-sonnet-4-5`. From the 4.6 generation onward the dateless ID is the fixed
  snapshot.
- Gate false alarms (3.8): a check right in 10/10 can still fail now and then; the
  nightly runs measure how often (first one: CI #121, 15.12.2026;
  measurements.md, CI). If more than one false alarm a month: confirm
  before turning red (re-run the failing email a few times inside the CI workflow, red
  only if the check fails again). Not a tolerance such as "164 of 165": it would
  miss every single-check break.
- Wobbling checks in CI (3.8): the 5 flaky checks are never judged in CI. Option:
  run only the wobbling emails ten times per push (about 17 cents) and judge them
  with the 3.7 table; catches large drops only. Reconsider when the golden set
  grows and the flaky group gets bigger.
- Workload identity federation for the CI key (3.8): short-lived tokens instead of
  a stored key. Needs our own token exchange, because the AI SDK does not do it
  (Stack facts). Module 12 (secrets management).
- `npm audit` findings in dev dependencies (3.8): 15 in promptfoo's tree, none
  reachable from our inputs. Module 9 (production concerns), together with a
  promptfoo upgrade as its own commit.
- Golden set size: 22 cases in Module 3. Expand when statistical resolution
  is needed (Module 6 onward), not before. 3.7: calibration and any confidence
  threshold need more emails with wrong intents; only four exist. Every
  situation has an email since 22.12.2026 (docs/decisions/golden-set.md).
- Lookups for reply drafts (6b), each with the extraction field it needs, a
  POLICY.md rule for extracting it, labels for the existing emails and a
  ten-run eval: getCustomerHistory (order questions and complaints without a
  valid order number, e.g. E-14); an invoice lookup (needs an invoice-number
  field: E-04 and E-22 name only an invoice, E-12 and E-18 also an order); a
  document lookup (needs a field for the requested document, e.g. E-15). Build
  one only if it teaches something the Module 4 lookups don't. POLICY.md
  Bekannte Lücken (since v1.4) documents the business side.
- Reply drafting is Module 6b (added to the roadmap in 3.1 as Module 5b). The
  LLM-as-judge eval for drafts and the reply-language decision go with it.
- Do `requestedAction` and `customerNumbers` earn their place in the approval
  queue UI? Module 8. `customerNumbers` has no pipeline consumer: the ERP
  stage never takes it (R-14). A possible consumer is a hint for the clerk
  when the sender is unknown (R-14's third example), display only. Removing
  the field may push K- numbers into `orderNumbers` (the model puts E-21's
  K-62418 there in every run; since 5.2 the extraction stage moves it to
  `customerNumbers`, which would then be gone), so it needs a ten-run eval.
- POLICY.md's examples were taken from the golden-set emails until v1.12
  (22.12.2026); since then they are invented (docs/decisions/golden-set.md).
  The prompt still takes its rules in general words, never POLICY.md's
  examples: an example teaches the model one case, not the rule. Examples in
  the prompt are a later means of their own (docs/eval-driven-development.md,
  step 22).
- Verbatim check (R-01, R-02): code can check, not decide, that every number
  and deadline the model returns stands in the email as written (Code or
  model, docs/decisions/pipeline.md). In the 5.2 baseline all 220 answers
  pass, so nothing breaks without it today. Open first: what the clerk sees
  when one fails (POLICY.md, decided by Felix). With the approval queue,
  Module 8. Not a regular expression that collects numbers: it would add the
  ones R-08 leaves out (E-06's A-44100, E-11's A-33012).
- K- numbers collected in code (5.3, 16.12.2026): for customer numbers
  POLICY.md has no counterpart to R-08, so by the code-or-model question
  (docs/decisions/pipeline.md) code could take every K- number from the
  email into customerNumbers, and a model that drops one (E-21 in 5.3)
  couldn't lose it. Not now: nothing reads customerNumbers yet.
