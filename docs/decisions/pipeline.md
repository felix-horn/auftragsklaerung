# Pipeline (Module 4.7)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

src/process-email.ts, tested in tests/component/process-email.test.ts (6
tests, a fake extractor and a fake ERP; invented customer and order records as in
src/3-erp/erp-stage.test.ts). No API call, no server. The tests check the
joining, which result goes where; the rules are tested next to their
functions.

- `processEmail({ emailText, senderEmailAddress, lookupDate },
  { extractEmail, erp })` returns a `ProcessedEmail`: `extraction`,
  `extractionUsage` (the request's tokens), `messageUrgency` (from
  escalation signals and a stated deadline, R-13), `erpStageResult` (the
  customer found by the sender address, R-14, and the outcome of each
  extracted order number, R-15 and R-16) and `urgencyAfterLookup` (raised
  by an overdue promise or a cancellation before shipping, R-17). Both
  urgencies are kept: the urgency of the message alone stays valid next
  to the raised one (R-17).
- The extractor and the ERP are passed in, the way runErpStage gets
  its Erp (ERP stage rules (Module 4.4)). `ExtractEmail` (in
  src/1-extraction/extraction-stage.ts since 5.2) is the shape of
  extractEmail (email text in, `{ output, usage }` out); an entry point
  passes extractEmail itself, tests pass a fake, so they need no API key.
  src/1-extraction/extract.ts is unchanged.
- What is passed in and what is imported (04.12.2026, Felix's question:
  why is runErpStage imported while extractEmail is passed in?). Passed
  in is what a test must replace: what reaches outside the process (the
  model request, the ERP over HTTP) and the clock (the lookup day). The
  rules are imported (runExtractionStage since 5.2, runErpStage,
  deriveMessageUrgency, deriveUrgencyAfterLookup), so every test of
  processEmail runs them. A
  passed-in runErpStage would let a test fake away who the sender is,
  which numbers are looked up and what may be shown (R-14 to R-16), the
  very rules the policy test checks. So the seam lies inside the ERP
  stage (rules | HTTP), and since 5.2 inside the extraction stage too
  (rules | extractEmail, next entry). extractEmail itself holds no code
  that acts without the model, and its prompt matters only to the model,
  whose answer a test fixes. What a fake extractor skips is
  the schema check on that answer (`Output.object`): a test can hand
  processEmail an extraction the schema would refuse (a confidence of
  1.4). Not done: import extractEmail and pass in the model (an AI SDK
  `LanguageModel`; in tests a mock model from `ai/test`, which 7.0.93
  exports). Both stages would then have the same seam, but extractEmail
  would take a model object instead of an ID, the promptfoo provider and
  process-golden-email.ts would change, the fakes would answer with JSON
  text instead of an object, and the request body reference would be
  written again, all for one schema check. Reconsider in Module 6b, when the
  reply drafts bring a second model request.
- Code or model, for each decision of stage 1 (Module 5.2, 15.12.2026;
  Felix's question why only the prefix rule went to code). Separating
  question: can a fixed rule make the decision for every case POLICY.md
  covers, from the form of the text or from facts already extracted, without
  understanding what the customer means? Yes: code, however often the model
  gets it right, since 10/10 on 22 emails promises nothing for the next one.
  No: the model; code may check what can be checked. CLAUDE.md stated this
  for the decisions after stage 1 (urgency, lookups); stage 1's prompt had
  not been checked against it. The prefix rule went to code in 5.2 from an
  idea of 21.09.2026 (3.1, with R-09), before E-21 existed or failed; R-07
  went to code after this check.

| Decision in stage 1 | POLICY.md | A fixed rule can decide it? | Who decides |
| --- | --- | --- | --- |
| What counts as a request; its category; one request or several | Begriffe, Kategorien, R-03 to R-05 | No: what the customer means | model |
| The requested action | R-06 | No | model |
| No requested action for Werbung | R-07 | Yes: it follows from the category | code, since 5.2 |
| Which orders are the subject | R-08 | No: E-06 also names a delivered order, E-11 one in a quoted older message; both stay out | model |
| The list of a number with our prefix | R-09 Stufe 1 | Yes: the prefix | code, since 5.2 |
| The list of a number without prefix, or none | R-09 Stufe 2 and 3 | No: what the customer calls it | model |
| Escalation signals | R-10, R-11 | No | model |
| The response deadline | R-12 | No: a date can be a delivery date | model |
| The requested action in our own words, in German | R-02 | No: summarising and translating need the meaning | model |
| Values quoted as written, nothing added | R-01, R-02 | Code can check it, not decide it | model; the check: backlog, Deferred design questions |

- Rejected for the numbers: a regular expression that collects every A- and
  K- number from the email (Felix's idea, 15.12.2026). It would add the
  numbers R-08 leaves out (E-06's A-44100, E-11's A-33012). Not rejected:
  code checking that the model's numbers stand in the email (the last row).
- Where those rules run (Module 5.2, 14.12.2026): in the extraction
  stage, after the extractor. runExtractionStage
  (src/1-extraction/extraction-stage.ts) gets the extractor passed in,
  sorts the order and customer numbers of its answer with
  assignIdentifiersByPrefix (R-09 Stufe 1) and removes the requested action
  from Werbung (removeRequestedActionFromSpam, R-07); processEmail and the eval's
  provider both call it, so the eval runs the extraction stage
  (GLOSSARY.md, Changed terms). Why stage 1: it delivers the extraction,
  the facts of the email as POLICY.md defines them, and stages 2 to 4
  compute new values from it. The two rules change those facts;
  urgency (R-13) is a new value. So the end of stage 1 is where the model's
  part ends, and the eval reads the answer there (evals/README.md, Evals
  and tests): after code that changes the model's answer, before code that
  computes something new from it. Eval or test is decided by who produces
  a value: whatever the model can change is measured by the eval, code
  alone is tested. Whether a value has a golden label decides nothing; the
  policy test uses the labels too (Felix's objection, 15.12.2026, to a
  first wording that made the labels the deciding question).
  Rejected:
  - Inside extractEmail (5.2 as first sent, Claude's): tests pass a fake
    extractor and would skip the rule. A pipeline test with a fake answer
    holding "K-20001" under orderNumbers failed: the number reached the ERP
    stage as an order number. extractEmail would also stop being one model
    request.
  - In stage 2, next to the urgency of the message (Felix's proposal): the
    eval would compare the model's unsorted lists, so E-21's two number
    checks would stay wrong in every baseline run and guard nothing. A model
    that stopped writing K-62418 at all would leave the gate green while
    the extraction lacked the customer number (no stage reads it yet; see
    backlog, Deferred design questions). The pipeline would also hold the
    numbers twice, and stage 2 would get a second job.
  - The prefix rule also in the number descriptions, the eval on the model's
    unsorted answer, the sorting after stage 1 (Felix's proposal,
    15.12.2026). The descriptions would probably get E-21 to 10/10, so its
    checks would be guarded on the model's answer and catch a wrong number
    such as "A-62418", as the current design does. But when the model puts
    K-62418 under orderNumbers again, the gate would turn red for an answer
    the sorting fixes, while the pipeline's result stays the same. It would
    also ask the model for a decision code makes, keep one rule in two
    places, and carry two versions of the numbers through the pipeline.
    The prefix rule in the descriptions alone, with the eval after the
    sorting (Felix's proposal, 16.12.2026), was measured in 5.3 and hurt:
    every wording that stated it made E-17 answer `other` instead of
    `complaint` in 3 or 4 of 10 runs, and together with an instruction to
    leave numbers out it made the model drop E-21's K-62418
    (measurements.md, 5.3). The descriptions name the prefixes only to say
    which numbers the customer's naming decides.
  Felix's objection to the first, Claude's call on the place. Since only
  code after the model request changed, the first version's ten-run eval
  is the 5.2 baseline: for the same model answers both versions return
  the same extraction (measurements.md, 5.2 baseline).
- The four stages one after the other: the extraction stage, urgency of the
  message, the ERP stage, urgency after the lookup (Claude's call, 4.7). The
  order lookups need the extracted numbers; only the sender lookup could run
  during the model request. Not done: it would save milliseconds of ERP time
  next to seconds of model time, needs runErpStage split in two, and would ask
  the ERP about emails whose extraction then fails.
- A failed extraction stops the pipeline: extractEmail's error comes
  through unchanged (NoObjectGeneratedError, NoOutputGeneratedError, or
  a network or key error) and no ERP lookup runs. POLICY.md puts the
  Abgleich after the Bewertung, and the urgency after the lookup starts
  from the urgency of the message (R-17). Never a
  fallback extraction (Eval harness). What the clerk sees for such an
  email is decided with Module 7's retries and dead letters, as a
  POLICY.md question for Felix; until then only an entry point sees the
  error.
- Mutations, each made once in a scratch copy, each failed exactly one
  test: customer numbers added to the order numbers; the urgency of the
  message returned as the urgency after the lookup; a fixed lookup day instead
  of the one passed in; a fallback extraction on failure.
- Entry point src/scripts/process-golden-email.ts (4.7 part 3): a golden case ID
  and a bare sender address as arguments (the golden set has no senders;
  entry points may import evals/golden/). It builds the ERP client from
  `loadConfig()`, takes today in Germany as the lookup day and passes
  extractEmail and the client to processEmail. Output, numbered in the
  order the pipeline runs: 1. the extraction with its tokens; 2. the
  urgency of the message; 3. the ERP lookup (the customer number or its
  text, then one line per extracted order number: the ERP's fields, or
  the text from outcomeTexts); 4. the urgency after the lookup, with a
  line saying whether the lookup left it unchanged or raised it (from …
  to …). ERP problems go to stderr, before all of it.
- Behaviour, checked in a scratch copy against the mock ERP with a
  stand-in for Anthropic's API (ANTHROPIC_BASE_URL pointed at a local
  server answering a fixed extraction; no model involved): missing or
  extra arguments, or an unknown ID, print the usage or the known IDs and
  exit 1. A schema-breaking answer is not caught: Node prints the
  NoObjectGeneratedError (about 170 lines: Zod's issues, then `text`, the
  raw answer) and exits 1. With the mock stopped the model request still
  runs, then the sender lookup reports no_connection on stderr and the
  ERP lookup shows „Auftragsbestand nicht erreichbar.“ (exit 0).
