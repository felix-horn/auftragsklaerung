# Backlog

Moved from CLAUDE.md on 04.12.2026, wording unchanged: experiments not
run yet, and design questions left for a later module. A section named in
the text is a file in docs/decisions/; CLAUDE.md, "Where things are", lists
the exceptions.

## Open experiments

Each changes one thing and is judged per check against the current baseline
(Noise and comparing runs): the 4.8 ten runs (from 25.11.2026; the 3.7 ten
runs before) until an experiment is adopted, then that experiment's ten runs
(CI, evals/baseline/). The target's result in the 3.7 baseline is given as
right/10; where the 4.8 baseline differs, Observed numbers (4.8) says so. Module 5 of the roadmap runs three of
them, in this order: Prefix assignment, Unnamed numbers, Reason vs. request.
The others wait for the larger golden set (Module 6 onward).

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
- Reason vs. request (R-04): say in the `intents` description that a fact which
  only explains another request is not an intent of its own. Targets: E-16
  (adds complaint; intents 0/10, also adds `other` in 3), E-18 (adds order_status;
  0/10).
- Unnamed numbers (R-09 Stufe 3): say in the number descriptions that a number the
  customer does not call an order or customer number is extracted into neither list.
  Target: E-07 (orderNumbers 0/10).
- Deadline extent: say in the `deadlineStated` description to quote the time
  together with the word that introduces it ("bis", "spätestens"). Target: E-12
  (deadlineStated 4/10, "30.04." 6×; counts from 9/10). E-08 (8/10, "Freitag" 2×)
  can only show harm.

## Deferred design questions

- A check wrong in every baseline run guards nothing (4.8, when the planned
  "end-to-end eval" became the policy test). E-16's intents check is wrong in
  all ten runs because the model adds `complaint`, although `cancellation`
  is always there. If a change made the model drop `cancellation`, the check
  would stay wrong and the gate green, and nothing else would notice; R-17's
  raise for a cancellation is outside the golden set. E-18 is the mirror
  case: its intents check is 0/10 (`order_status` added), so a change that
  adds `cancellation` would go unnoticed too. A wobbling check hides a break
  the same way: E-12's `deadlineStated` is 7/10 on the wording and its
  urgency is high from `legal_threat` either way, so a dropped deadline on
  E-12 is unguarded; only the ten-run comparison would see it. Module 5's
  reason-vs-request experiment targets E-16's and E-18's added intents.
- Finer checks, the fix for the entry above: a coarser check compares less
  detail than the answer holds, so it wobbles less and is guarded more
  often, but misses what it can't tell apart (GLOSSARY.md, "coarse
  check, finer check"). Two, both planned as the first step of Module 5,
  "Finer checks", before the three experiments (Claude's proposal, Felix's
  OK, 02.12.2026; until then: "with the larger golden set, Module 6
  onward"):
  - Deadline presence. The `deadlineStated` check splits into
    `deadlinePresent` (is there a deadline?) and `deadlineWording`;
    `deadlinePresent` replaces the urgency check (Claude Code's proposal,
    4.8). Felix raised the urgency check again on 01.12.2026, reversing the
    30.11. decision to keep it: in the 220 stored 4.8 baseline answers,
    presence is right 10/10 on all 22 emails, E-08 and E-12 included, and
    `escalationSignals` 220/220. `deriveMessageUrgency` reads only those
    two, so the urgency check guards nothing extra once presence is
    checked. The rule stays tested by message-urgency.test.ts. The names
    are eval checks; the answer's field stays `deadlineStated`.
  - One intents check per intent, so that "is `cancellation` right?" is a
    check of its own (E-16, E-18).
  Graded on the 220 stored baseline answers, not a new run: the gate reads
  the pass/fail results stored with each answer (evals/gate.ts), so the
  step grades the stored answers with the new checks, and only the checks
  change, not the answers (no fresh noise, no API cost).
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
  of 10 runs; E-17 answers `other` instead of `complaint` in 2 of 10.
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
  nightly runs measure how often. If more than one false alarm a month: confirm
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
  threshold need more emails with wrong intents; only four exist.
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
  the field may push K- numbers into `orderNumbers` (E-21 already does so in
  10/10 baseline runs), so it needs a ten-run eval.
- POLICY.md's examples are taken from the golden-set emails. So POLICY.md, or
  any excerpt of it, must never be put into the prompt: the eval would then
  measure how well the model repeats examples it was shown, not how it handles
  new emails. If the policy is ever to be used as prompt material, the golden
  set needs fresh emails first.
