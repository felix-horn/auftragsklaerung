---
paths:
  - "src/3-erp/**"
  - "mock-erp/**"
  - "contracts/**"
  - "orval.config.ts"
  - "tests/integration/**"
---

# The ERP stage, the mock ERP and the contract

Moved from CLAUDE.md on 04.12.2026.

Read before changing:

- why the ERP stage is code only, its test data and the policy test:
  docs/decisions/erp-stage.md
- the mock ERP: docs/decisions/mock-erp.md and mock-erp/README.md
- the stage's rules, types and fakes: docs/decisions/erp-stage-rules.md
- the contract and the generated code: docs/decisions/erp-contract.md; a
  new document from the ERP team follows its numbered steps
- the HTTP client: docs/decisions/erp-client.md

## Conventions

- contracts/ holds documents other teams own (contracts/erp-api.json, the
  ERP's OpenAPI document): never edited, replaced as a whole.
  Each side of a contract generates its own code from them (npm run
  erp:generate): src/3-erp/generated/ for our application, mock-erp/generated/
  for the mock. Never edited by hand, committed, and checked by CI against
  a fresh generation.
- mock-erp/ stands in for an outside system (Module 4.3): neither pipeline nor
  eval code. It imports nothing from src/: its contract is its own
  generated copy (mock-erp/generated/), so the document is the only link
  between the two sides (taken from Felix's earlier work project, 4.5). Pipeline
  code in src/ never imports mock-erp/; tests may start it as the stand-in
  ERP (tests/integration/erp-client.test.ts, 4.5).

## Commands

- `npm run erp` — the mock ERP on 127.0.0.1:4100 until Ctrl+C (see Mock ERP
  (Module 4.3)); no API call. Try
  `curl -s -w "\n%{http_code}\n" http://127.0.0.1:4100/orders/A-44821`.
- `npm run erp:generate` — orval regenerates src/3-erp/generated/erp-api.ts and
  mock-erp/generated/erp-api.ts from contracts/erp-api.json (see ERP
  contract (Module 4.5)); no API call. CI runs it too and fails if the
  result differs from the commit.
