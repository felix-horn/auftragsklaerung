# ERP stage (Module 4.2)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

Business rules: docs/POLICY.md R-14 to R-17 (since v1.4). Decided in 4.2;
built from 4.3 on.

- Pipeline: email text and sender address in. The text goes to the extraction
  stage (one model request, the extractor unchanged during Module 4; since
  5.2 the stage also sorts its numbers by prefix, see Pipeline); the sender
  address goes
  to the ERP stage.
  Then urgency: R-13 from the extraction, raised by R-17 from order data.
  Later: reply drafts (6b), approval queue (8).
- The ERP stage is code only. Rules in code pick its lookups from what the
  extractor extracted and from the sender address. No model calls a tool, and
  no ERP answer reaches the extractor, so R-01 holds by construction. A
  workflow in Anthropic's sense (predefined code paths), shaped as prompt
  chaining with a code step between model requests.
- Two ERP functions in Module 4 (mock ERP, 4.3):
  - findCustomerByEmailAddress: every email (R-14). The match ignores case; a
    customer number in the text identifies nobody.
  - findOrderByNumber: every extracted order number when the sender is assigned
    to a customer, whatever the intent (R-15). Five digits with "A-", "a-",
    "A" or "a" in front, or with nothing in front, are looked up as "A-" plus
    the five digits (POLICY.md v1.6); nothing else is looked up.
    Returns status, promised delivery date, shipping date and the owning
    customer; the result is one of the R-16 outcomes. Customer numbers are
    never looked up, so no "K-" is added anywhere.
  - The permission check and the R-16 texts are enforced in code. A refused
    lookup returns only its outcome text, nothing about the order.
- Mock ERP (built in 4.3): a plain `node:http` server in this repo, started as
  its own process, serving one JSON file of invented customers (with contact
  addresses) and orders. The seed holds what the policy cases need (see
  Mock ERP (Module 4.3)). Zod schemas are the contract: the mock validates
  its data with them on load, our client validates every response with
  them. Since 4.5 each side generates its own copy from the ERP's OpenAPI
  document (ERP contract (Module 4.5)). Base URL from `ERP_BASE_URL` in
  .env. Errors: 404 for an unknown order or address, and
  "not reachable"; both map to R-16 outcomes. "Today" for R-17 is passed in,
  never read inside the stage. Not Next.js: Next.js practice comes in Module
  8, where it is the app.
- Taken from Felix's mock backend of an earlier work project, scaled
  down: base URL from env, a seed with problem cases, one contract for mock
  and client (since 4.5 one OpenAPI document, from which each side
  generates its own Zod schemas), deterministic time. Not taken, because nothing in Module 4
  writes data or lets a model call tools: a generated client and generated
  server types (4.5 took the OpenAPI document as the contract's source and
  generates Zod schemas from it, not a client), monorepo, handler registry, stateful database, per-case
  database IDs, management endpoint, tool definitions derived from the spec
  (the last one fits Module 13's MCP server).
- A lookup is built in the module that builds the step consuming its result.
  getCustomerHistory, invoice and document lookups wait for 6b (Deferred design
  questions); checkStockLevel has no consumer (POLICY.md Kontext: the Vertrieb
  makes offers).
- When the model should choose the action instead (a `nextAction` field or
  tool calling): only when no extracted field decides the choice and calling
  every candidate is not acceptable (functions that change data, or a large
  tool set). Not the case in Module 4.
- Rejected in 4.2 (evidence: one run each in 4.1, Ways to use a tool):
  - Routing inside the extraction (`nextAction`, Felix's 4.1 design). It
    restates what `orderNumbers` decides and can contradict it; a field with
    one order forces a guess on E-02 (R-08: extract both); its golden labels
    would need a POLICY.md rule that code can apply directly.
  - Extraction after a lookup in one SDK loop. The extraction is written with
    ERP data in context (R-01; no leak in the one run, rate unmeasured), and an
    ERP error reaches the model mid-loop.
  - A separate step with its own tool loop. A second model answers what the
    extraction already answered.
  - Not used as reasons (Felix, 4.1): API cost, eval baseline stability.
- Sources read for the decision: Anthropic, "Building effective agents"
  (19.12.2024): workflows (in Anthropic's sense) for well-defined tasks, agents
  where the steps can't be fixed in advance. AI SDK docs in
  node_modules/ai/docs/03-agents/: 01-overview.mdx and 03-workflows.mdx
  (routing example: the model classifies, code picks the next step from a
  table).
- Test data. The sender address is email metadata, never extracted, and not
  part of a golden case. Policy cases (pipeline cases until 02.12.2026)
  live in tests/component/policy-acceptance-cases.ts (4.8; in
  evals/golden/ until 4.9, in tests/component/pipeline-cases.ts until
  02.12.2026, in the test's own file until 04.12.2026): golden email ID + a
  copy of its golden labels + invented sender + lookup day + the rules that
  decide the result, one line per rule + expected result under R-13 to
  R-17. The rule lines explain each expected value; Claude worded them on
  04.12.2026. One text serves several cases (E-06 from the order's owner, from
  another customer's contact, from an unknown address). An order number without
  prefix that the customer calls an order (R-09 Stufe 2): E-08 since 4.8
  („Bestellung 52880“, Golden set).
- The expected results are labels, decided by Felix from POLICY.md and the
  seed, never by running the code. Why Felix and not Claude, who wrote the
  code and its unit tests and knew the results (Felix's question, 4.8): an
  expected result from the code's author shares the code's reading of
  POLICY.md, so it catches slips but never a misreading. These cases join
  R-09's labels, the sender, the seed, R-15, R-16 and the lookup day (R-17)
  into one result that no single POLICY example states, and they check the
  module's done-when. Claude's values, entered beforehand, equal Felix's.
  Felix's first reading of "E-06 from an unknown address" looked A-44821 up
  and refused it; R-15 says nothing is looked up, R-14's example didn't
  say so: clarified in POLICY.md v1.10. Claude says why when it asks for
  labels it could fill in itself.
- Why the policy cases run on every change, not only once (04.12.2026,
  Felix's question: the stages after the extraction are deterministic):
  determinism decides test or eval, not who writes the expected values, and
  a misreading is deterministic too. The code's author changes their own
  tests along with the code; the policy cases are the only tests of that
  reading the author doesn't change. Checked once in a scratch copy: R-15
  changed to need the "A" prefix failed three tests in
  src/3-erp/erp-stage.test.ts and "E-08 from the order's customer", while
  tests/component/process-email.test.ts passed (it uses A-10001 only). The
  need comes from two people, the code's author and the owner of POLICY.md,
  not from the author being an AI: with one person, the cases would add
  nothing over that person's own tests (as with R-13, Eval comparison).
  Model-chosen tool calls (Module 13) would need Felix's labels whoever
  writes the code, as the extraction does. The comment above `policyCases`
  says this for the reader.
- Policy test (4.8; the pipeline test until 02.12.2026),
  tests/component/process-email-against-policy-cases.test.ts: each policy
  case runs through processEmail with the case's golden labels in place of
  the model's answer (checked against evals/golden/cases.ts first), the HTTP
  client and the mock ERP with mock-erp/data.json (started on a free port,
  as in tests/integration/erp-client.test.ts). No API call. It compares the
  urgency of the message (since 04.12.2026), the sender's customer, each
  order number as looked up with its outcome kind, and the urgency after the
  lookup; any problem the client reports fails the case. A failure is never
  the model's: the code and the expected result read POLICY.md differently,
  the seed lacks a customer or order record, or a golden label changed and the case still
  shows the old one.
  Cases: E-06 ×3 (the done-when and R-14), E-08 (R-15 adds "A-" to „52880“),
  E-16 (R-17, cancellation before shipping). Not cases: E-07 and E-21 (their
  labels hold no order number; the model's wrong numbers are the extraction
  eval's), the promised day itself (src/4-urgency-after-lookup/urgency-after-lookup.test.ts), an
  unreachable ERP
  (tests/integration/erp-client.test.ts, src/3-erp/erp-stage.test.ts).
  One test per case through vitest's `test.for(policyCases)("$name", …)`; a
  case whose expected result is null returns `skip(…)` (the `return` lets
  TypeScript narrow `expected`; checked with vitest 5.0.1, 02.12.2026).
- Policy test and tests/component/process-email.test.ts run the same
  pipeline and ask different things (02.12.2026, Felix's question): the
  latter uses invented customer and order records and a fake ERP, and its expected values come
  from the code's author, so it checks which stage's result goes where; the
  policy test uses golden emails, the seed over HTTP and Felix's labels, so
  it checks the code's reading of POLICY.md. Its urgency after the lookup
  stays: E-16 is the only check of R-17's cancellation raise with Felix's
  values.
- File names (04.12.2026, Felix's request): by the convention that
  `<name>.test.ts` tests `<name>.ts`, policy-cases.test.ts read as a test of
  the cases themselves, and before it pipeline-cases.test.ts next to
  pipeline-cases.ts as cases that process-email.test.ts uses. Now the test
  file names what it runs (processEmail against the policy cases), and the
  cases file, policy-acceptance-cases.ts, says what the cases are:
  acceptance cases in the usual sense, where the owner of a requirement
  decides what is accepted. policy-cases-decided-by-felix.ts, the name for
  a few hours on 04.12.2026, was dropped: a company names the role, not the
  person, and documents the owner in .github/CODEOWNERS (Goal). The
  CODEOWNERS entry enforces nothing here (no pull requests); it is kept for
  the practice.
- Why it isn't called an end-to-end test (4.8, Felix's question; sources:
  martinfowler.com/testing, Clemson's "Testing Strategies in a Microservice
  Architecture", Richardson's "Microservices Patterns" ch. 10): an end-to-end
  (broad-stack) test runs most of the system, entered where its user enters,
  through the UI (Selenium, Playwright) or the API. This one starts at
  processEmail and replaces the model with the labels and the ERP with the
  mock: a component test in Clemson's and Richardson's levels (one service, its
  dependencies stubbed). The integration test in their sense is the client
  against the mock (tests/integration/erp-client.test.ts). Named after what it
  checks (the code against POLICY.md as Felix reads it; named after what it
  runs, "pipeline test", until 02.12.2026), not its level: to a frontend reader "component test" means a UI
  component, and Module 8 adds a UI. Its folder, tests/component/, names the
  level (4.9). Eval writing also uses "end-to-end" for grading a whole pipeline
  (Anthropic's RAG cookbook prints "Evaluating End-to-End"); here the word
  names only the test level, and the other sense is "an eval of the whole
  pipeline" (4.8). An end-to-end test needs a place where an email arrives and
  a surface where the clerk sees the result; neither exists before Module 8's
  approval queue. Closest today: `npm run process:golden-email` (4.7), the real
  model and the mock ERP as its own process, from the command line; it checks
  nothing.
- Why a test and not the planned "end-to-end eval" (4.8, Felix's objection,
  checked in the code): after the extraction stage only code runs, and the
  extraction eval grades every field the ERP stage reads (orderNumbers,
  intents, escalationSignals and deadlineStated through urgency) at least as
  strictly as the stage reads it. An eval of the whole pipeline would find
  no model error the extraction eval misses, except behind a check that is
  wrong in every baseline run (Deferred design questions). An eval of the
  whole pipeline belongs where uncertain steps follow the first: the reply
  drafts (Module 6b), model-chosen tool calls (Module 13).
