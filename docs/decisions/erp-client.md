# ERP client (Module 4.5)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

src/3-erp/erp-client.ts implements `Erp` over HTTP against the paths of
contracts/erp-api.json; src/scripts/utils/config.ts gives it the base URL. Every fact
below was checked in a scratch copy (Node 24.21.0, zod 4.5.4) or on
Felix's Mac.

- `createErpClient({ baseUrl, reportProblem, timeoutMilliseconds })`. An
  entry point builds it: `loadConfig()` (src/scripts/utils/config.ts, the only place that
  reads environment variables), then `baseUrl: config.erpBaseUrl`. Pipeline
  code gets the client passed in (4.4) and never imports config.ts, so unit
  tests and CI need no .env.
- Answers: 200 whose body passes the generated schema → `found`; 404 whose
  body passes the operation's not-found schema (one allowed text) →
  `not_found`; everything else → `unreachable` (POLICY.md v1.8: an answer
  that is not in the agreed form counts as „nicht erreichbar“).
- Every `unreachable` first calls `reportProblem` with an `ErpProblem`:
  kind, request ("GET <url>"), status (null without an answer), detail.
  | kind | when | detail |
  |---|---|---|
  | no_connection | fetch fails: nothing listening, unknown host | network code and message, e.g. `ECONNREFUSED: connect ECONNREFUSED 127.0.0.1:4100` |
  | timeout | no complete answer in time, headers or body | `no complete answer within <n> ms` |
  | unexpected_status | not 200 or 404 (500, 503, 401, …) | `status <n>` |
  | not_json | the body is not JSON | `content type <type>` |
  | breaks_contract | a 200 or 404 that fails its schema | Zod's issues, `field: message`; for a 404 plus "is ERP_BASE_URL right?" |
  `describeErpProblem` turns one into a line for a log;
  src/scripts/process-golden-email.ts prints it on stderr.
- Why a function and not a field in `ErpAnswer` (4.5, Claude's call; in
  4.4 Felix had been told "the client returns the details"): in the
  answer, the details would have to travel through `runErpStage`, whose
  result goes to the clerk. Through `reportProblem` they never enter it,
  and runErpStage and its tests stay unchanged. The client prints nothing;
  the entry point decides where problems go.
- Never the ERP's body in a problem: it holds customer data.
  `response.json()` on an HTML page fails with a SyntaxError that quotes
  the body ("Unexpected token '<', "<html>…" is not valid JSON"), so
  not_json reports the content type only. Zod 4.5.4's messages name the
  field and the expectation, not the value received (tested with a date
  "02.11.2026": `promisedDeliveryDate: Invalid ISO date`). The request line
  of a customer lookup does hold the sender address in its query; where
  such lines may be stored is Module 9's decision.
- Timeout: `fetch(url, { signal: AbortSignal.timeout(n) })`, default 5000 ms
  (the mock answers in milliseconds; an ERP that needs seconds is in
  trouble, and the email waits). The signal also ends a body that stops
  halfway: the test gets status 200 and kind timeout. Retries are Module 7.
- Node 24.21.0 fetch: nothing listening → TypeError "fetch failed" whose
  `cause` has code ECONNREFUSED; unknown host → cause code ENOTFOUND; the
  timeout → DOMException named "TimeoutError", during headers and during
  the body.
- The address goes through `URLSearchParams` ("email" is the ERP's name
  for the parameter): unencoded, "+" arrives as a space and the customer
  is not found.
- Tests: tests/integration/erp-client.test.ts, 16. Six documented answers
  against the mock ERP started on a free port (port 0), each also asserting
  that no problem was reported. Ten failures: a closed port; eight against a
  server in the test file that misbehaves on purpose (never in the mock, which
  answers only as the document says), the last of them through runErpStage,
  whose outcome carries no details; a wrong base URL against the mock with the
  exact log lines. A server with requests that never get an answer needs
  `closeAllConnections()` before `close()`, or close waits for them.
- Config (src/scripts/utils/config.ts, 5 tests): `parseConfig(env)` returns `valid` with
  the config or `invalid` with Zod's problems as text; `loadConfig()`
  prints them and exits with code 1. ERP_BASE_URL must be an http(s) URL
  (`z.url({ protocol: /^https?$/ })`; "localhost:4100" is a valid URL with
  the scheme "localhost:", so the protocol rule is what refuses it); a
  trailing slash is removed. dotenv never overrides a variable already set
  in the shell, so `ERP_BASE_URL=… npx tsx …` wins over .env.
