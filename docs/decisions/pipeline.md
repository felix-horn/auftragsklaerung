# Pipeline (Module 4.7)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

src/process-email.ts, tested in tests/component/process-email.test.ts (5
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
  its Erp (ERP stage rules (Module 4.4)). `ExtractEmail` is the shape of
  extractEmail (email text in, `{ output, usage }` out); an entry point
  passes extractEmail itself, tests pass a fake, so they need no API key.
  src/1-extraction/extract.ts is unchanged.
- What is passed in and what is imported (04.12.2026, Felix's question:
  why is runErpStage imported while extractEmail is passed in?). Passed
  in is what a test must replace: what reaches outside the process (the
  model request, the ERP over HTTP) and the clock (the lookup day). The
  rules are imported (runErpStage, deriveMessageUrgency,
  deriveUrgencyAfterLookup), so every test of processEmail runs them. A
  passed-in runErpStage would let a test fake away who the sender is,
  which numbers are looked up and what may be shown (R-14 to R-16), the
  very rules the policy test checks. So the seam lies inside the ERP
  stage (rules | HTTP) but around the whole extraction stage: extractEmail
  holds no code that acts without the model, and its prompt matters only
  to the model, whose answer a test fixes. What a fake extractor skips is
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
