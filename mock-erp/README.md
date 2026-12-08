# mock-erp/

A stand-in for the ERP team's server, the company's order system („Auftragsbestand“): a real HTTP server with invented customers and orders, so that our ERP client, the scripts and the tests have something to talk to. It plays the ERP team's side of the contract. It imports nothing from `src/`, and nothing in `src/` imports it: the ERP team's OpenAPI document is the only link between the two sides.

**From the contract to the running server**

```
contracts/erp-api.json     the ERP team's OpenAPI document; never edited,
  │                        replaced as a whole by a new version
  │
  │  npm run erp:generate  (orval; target erpMock in orval.config.ts)
  ▼
generated/erp-api.ts       Zod schemas, one per operation and status code,
  │                        under orval's names; never edited
  │
  ├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌ from here on: written by hand ╌╌╌╌╌╌╌╌╌╌╌╌
  │
  │  imports the 200 schemas by orval's names
  ▼
data-schema.ts             the rules for data.json: the contract's schemas,
  │                        plus two rules the document can't express
  │
  │  data.json must pass them (data.test.ts; main.ts won't start otherwise)
  ▼
data.json                  the seed: invented customers and orders
  │
  │  read by main.ts and passed to createMockErp (tests pass data of their own)
  ▼
server.ts                  createMockErp(data): the two lookups, answered
  │                        from the data it is given
  │
  │  imported by main.ts
  ▼
main.ts                    npm run erp: checks data.json, then listens on
                           http://127.0.0.1:4100
```

1. **The contract.** `contracts/erp-api.json` (OpenAPI 3.1) describes the two lookups and every answer to them: the customer for a contact address, and an order by its number. The ERP team owns it. A new version replaces the file as a whole.
2. **Generating.** `npm run erp:generate` runs orval twice on the same document: once for our application (`src/3-erp/generated/`) and once for the mock (`generated/` here). The two files are identical. There are two so that neither side imports the other's code, as when the ERP team generates its own side in their own repository. The schemas carry orval's names, operationId plus status code (`FindCustomerByEmail200Response`, `GetOrder404Response`). The mock uses them directly; our side renames them in `src/3-erp/erp-contract.ts`.
   - Becomes a check: `pattern` (`A-` or `K-` plus five digits), `format: date` and `format: email`, `enum` (the three order statuses), nullable fields, required fields. Each documented 404 gets a schema that allows exactly one error text, so a missing customer or order can be told apart from a wrong URL.
   - Does not: `description` and `example` (`.describe()` text, no check).
3. **Rules for the data.** `data-schema.ts` takes the generated 200 schemas for a customer and an order and adds what the document says only in prose or not at all: contact addresses are lower case (the document says so in a description, which generates no check), and no customer number, contact address or order number appears twice (each lookup must find at most one customer or order record).
4. **The seed.** `data.json`, checked against those rules. What it holds and which test or script needs it: see *The seed* below.
5. **The server.** `server.ts` exports `createMockErp(data)`, a plain `node:http` server with no business rule. It answers like an ERP answers our service account: exact address match, no "A-" added, every order to every caller. Lower-casing the sender (R-14), adding "A-" (R-15) and refusing another customer's order (R-16) are our code's job, in `src/3-erp/erp-stage.ts`.

   | Request | Answers |
   |---|---|
   | `GET /customers?email=<address>` | 200 the customer record; 404 `no customer with this contact address`; 400 `query parameter email is required` |
   | `GET /orders/<orderNumber>` | 200 the order record; 404 `no order with this number` |
   | anything else | 404 `no such endpoint` |

6. **Starting.** `main.ts` (`npm run erp`) reads `data.json`, checks it with `data-schema.ts`, refuses to start on any problem (exit code 1, every problem listed) and otherwise listens on `127.0.0.1:4100` until Ctrl+C, printing one line per request.

**What checks each step** (`npm test` and CI; no API call)

| Step | Check |
|---|---|
| Generating | CI step "Generated code matches contracts/": regenerates both copies and fails on any difference, so a forgotten `npm run erp:generate` or a hand edit is caught |
| Rules for the data | `data-schema.test.ts`: each rule, with invented customer and order records |
| The seed | `data.test.ts`: `data.json` against the rules, without starting the server |
| The server | `server.test.ts`, the contract test: one hand-written case per answer, sent to a server started on a free port with invented data and checked against the generated schemas. Its last test reads `contracts/erp-api.json` and fails if the document lists an answer no case checks, or a case checks an answer the document no longer lists |

**The seed** (as of 04.12.2026; `data.json` is the source)

| Customer | Contact addresses | Orders | Needed for |
|---|---|---|---|
| K-51320 | einkauf@, l.vogt@kessler-fluidtechnik.example | A-44821 in progress, promised 2026-11-06; A-44100 delivered | E-06 from the order's owner, the Module 4 done-when (A-44821 is asked about; A-44100 is only mentioned) |
| K-58047 | bestellung@wendt-maschinenbau.example | none | E-06 from another customer's contact: the order is refused |
| K-58316 | purchasing@halvorsen-hydraulics.example | A-52140 in progress, promised 2026-12-03 | E-16: a cancellation before shipping raises the urgency (R-17) |
| K-63370 | einkauf@moorfeld-armaturen.example | A-52880 in progress, promised 2026-12-10 | E-08: „52880“ without prefix is looked up as A-52880 (R-15) |

Order numbers may come from a golden email's text: the company's orders exist whatever we label. Customer and order records are never derived from golden labels, no sender address is built from an email's signature, and POLICY.md's example customers are not reused, so that relabelling an email never forces a change here.

**Who uses it**

- `npm run process:golden-email`: start `npm run erp` in another terminal first; `.env` (copied from `.env.example`) points `ERP_BASE_URL` at `http://127.0.0.1:4100`.
- `tests/integration/erp-client.test.ts` and the policy test (`tests/component/process-email-against-policy-cases.test.ts`) start `createMockErp` themselves on a free port. The policy test uses `data.json`, so a policy case that needs a new customer or order adds it here.

**When the ERP team sends a new document**

Only the first two files follow by themselves: replace `contracts/erp-api.json`, run `npm run erp:generate`, and read the diff of `generated/erp-api.ts` first; it is the change in Zod terms. Everything below the line in the diagram is written by hand, and the new document may need a change in it:

| File | Needs a hand change when the new document … | What tells you |
|---|---|---|
| `data-schema.ts` | renames an operation or a status code (orval's names change); or now expresses one of the two extra rules itself (then that rule goes) | `npx tsc --noEmit` (an import that no longer exists) |
| `data.json` | adds a required field, or a pattern or enum that existing records break | `data.test.ts`; `npm run erp` refuses to start |
| `server.ts` | changes a path, a parameter, a status code or an error text | `server.test.ts` |
| `server.test.ts` | renames schemas (its imports, as in `data-schema.ts`); adds or removes a lookup or an answer (a case in `answerCases`, and the answer in `server.ts`) | `npx tsc --noEmit` for the names; its last test for an answer without a case, naming the answer |
| `main.ts` | rarely: it only checks the seed and starts the server | — |

The full steps, our side (`src/3-erp/erp-contract.ts`, the client) included, are in `docs/decisions/erp-contract.md`. The document, both generated files and every hand change go into one commit, so that one commit is one contract version.

Our side of the contract, the ERP client and the ERP stage: [`src/README.md`](../src/README.md).
