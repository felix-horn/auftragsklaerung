# Auftragsklärung

LLM-based triage of German B2B customer emails for a fictional industrial parts
supplier. A model extracts the facts of each email; code applies the business
rules and looks the orders up in an ERP. A versioned business specification, a
hand-labelled golden set and an eval gate in CI measure every change.

[![CI](https://github.com/felix-horn/auftragsklaerung/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/felix-horn/auftragsklaerung/actions/workflows/ci.yml)

**Kurz auf Deutsch.** Lernprojekt aus meinem selbst konzipierten Curriculum
„AI Integration Engineer“. Ein Sprachmodell ordnet die eingehenden E-Mails eines
fiktiven Zulieferers für Industrieteile ein und hält die Fakten fest: Anliegen,
Auftrags- und Kundennummern, Fristen, Eskalationsmerkmale. Regeln im Code leiten
daraus die Dringlichkeit ab und fragen das ERP ab; ein Kunde erhält dabei nur
Auskunft zu seinen eigenen Aufträgen. Die fachlichen Regeln stehen unabhängig
von jedem Prompt in [`docs/POLICY.md`](docs/POLICY.md). Ein Golden Set aus 42
E-Mails prüft das System jede Nacht und bei jedem Push, der die Auswertung
beeinflussen kann, in GitHub Actions.
Antwortentwürfe und die Freigabe durch eine Mitarbeiterin folgen in späteren
Modulen; nichts wird automatisch versendet.

## What it does today

| Stage | Done by | What happens | Code |
|---|---|---|---|
| 1. Extraction stage | model, one request | Extracts the intents, order and customer numbers, the requested action, a stated deadline and escalation signals. Structured output, validated with Zod. | `src/1-extraction/extract.ts`, `src/1-extraction/schema.ts` |
| 2. Urgency of the message | code | low, medium or high, from the escalation signals and the deadline (R-13) | `src/2-message-urgency/message-urgency.ts` |
| 3. ERP stage | code | Finds the customer by the sender address (R-14), looks up each extracted order number (R-15), shows only the sender's own orders (R-16) | `src/3-erp/erp-stage.ts`, `src/3-erp/erp-client.ts` |
| 4. Urgency after the lookup | code | Raised to at least medium for an overdue delivery promise or a cancellation before shipping (R-17) | `src/4-urgency-after-lookup/urgency-after-lookup.ts` |

`processEmail` in `src/process-email.ts`, the processing pipeline, runs the four
stages in order. R-xx are rule IDs in [`docs/POLICY.md`](docs/POLICY.md). The
eight intent categories: order status, complaint, purchase inquiry, invoice
question, cancellation, document request, spam, other.

Planned (see [Status](#status)): retrieval over the company's terms, German
reply drafts, a human approval queue.

## One email through the pipeline

E-06 from the golden set:

> Guten Tag, die Lieferung zu Auftrag A-44100 kam letzte Woche vollständig an,
> vielen Dank dafür. Bei Bestellung A-44821 warten wir hingegen noch auf eine
> Versandbestätigung. Können Sie mir den Status nennen? MfG, R. Hoffmann

The extraction as the model returned it in 5 of the 10 baseline runs
(`evals/baseline/`; the other five differ only in the confidence or in the
wording of the requested action):

```json
{
  "intents": [{ "type": "order_status", "confidence": 0.95 }],
  "orderNumbers": ["A-44821"],
  "customerNumbers": [],
  "requestedAction": "Status der Bestellung A-44821 mitteilen",
  "deadlineStated": null,
  "escalationSignals": []
}
```

A-44100 only gives context, so it is not extracted (R-08). There is no escalation
signal and no deadline, so the urgency of the message is low.

What the ERP lookup of A-44821 returns depends on who sent the email (mock ERP,
`npm run process:golden-email`):

| Sender | Result |
|---|---|
| `L.Vogt@kessler-fluidtechnik.example`, a contact of K-51320, which owns the order (case is ignored) | the order: in progress, delivery promised for 2026-11-06 |
| `bestellung@wendt-maschinenbau.example`, a contact of another customer | „Kein Auftrag mit dieser Nummer für diesen Kunden.“, the same answer as for an order that does not exist |
| `info@unbekannt.example` | „Absender ist keinem Kunden zugeordnet.“ |

Looked up on 2026-11-07 or later, the promise is overdue and the urgency after
the lookup rises to medium (R-17).

`tests/component/process-email-against-policy-cases.test.ts` checks these
three results, and two more emails, in every `npm test`: the pipeline with the
golden labels in place of the model's answer, against the mock ERP over HTTP.
The expected results come from `POLICY.md`, decided by its owner rather than
by the code's author (`tests/component/policy-acceptance-cases.ts`;
ownership in `.github/CODEOWNERS`).

## Design decisions

- **The specification comes before the prompt.** `docs/POLICY.md` (German, v1.11)
  states the business rules in business terms, with stable rule IDs. The golden
  labels are derived from it, never from the system prompt, so rewording the
  prompt cannot move a label. The prompt is an implementation under test.
- **The model extracts facts; code makes the decisions.** Urgency, which list a
  prefixed number belongs in, that Werbung gets no requested action, and which
  ERP lookups run follow from extracted facts by fixed rules, so they are code with
  unit tests. No model calls the ERP and no ERP answer reaches the extractor,
  so the extractor can only extract what the email says (R-01). Model-driven
  tool calling was built and compared first: over raw HTTP in Module 1, then
  with the AI SDK in Module 4.1 (the loop by hand, the loop run by the SDK, a
  ReAct-style action field, tool choice settings; scripts at the tag `module-4`),
  then rejected for this stage. Reasons and rejected designs:
  [`docs/decisions/erp-stage.md`](docs/decisions/erp-stage.md).
- **Evals where the model decides, tests where code does.** After the extraction
  stage only code runs, and the eval already grades every field the ERP stage
  reads. So the whole pipeline is checked by a test with the golden labels in
  place of the model's answer, not by a second eval. An eval of the whole pipeline
  earns its place once another model stage follows: the reply drafts.
- **Permissions are enforced in code, not in the prompt.** The requester is the
  registered sender address, never a customer number in the text. Another
  customer's order and a missing order get the same answer, so the answer does
  not reveal whether the order exists.
- **The ERP owns its contract.** Its OpenAPI document (`contracts/erp-api.json`)
  is the source. orval generates Zod schemas from it for our client and,
  separately, for the mock, so neither side imports the other's code. CI fails
  when generated code no longer matches the document. Every answer the client
  can't use (no connection, timeout, unexpected status, not JSON, a body that
  breaks the contract) reaches the clerk as „Auftragsbestand nicht erreichbar.“;
  developers get a report without the ERP's body, which holds customer data.
- **Variance is measured, not configured away.** The model thinks
  adaptively and rejects sampling parameters, so the same email can
  come back differently. The baseline is ten runs, and a change is judged
  against it check by check.

## How it is measured

| | |
|---|---|
| Golden set | 42 emails, most of them German, as typed TypeScript, Zod-validated on load, labelled from `POLICY.md` alone; each case names the policy version that decided it. 20 of them (since 25.12.2026) were written by another model that knew none of the rules, and labelled before our model saw them; no result for them yet |
| Second annotator | Gemini in a fresh session with only `POLICY.md`, `LABELLING.md` and the email texts: 152 of 154 field labels agreed (98.7%) before reconciliation. This measures how clearly the policy decides, not the model. |
| Checks | 15 per email (schema validity, one per intent type, five fields, deadline presence), 630 per run (330 with the 22 emails of the baseline below) |
| Ten runs of the unchanged extraction stage (baseline of 23.12.2026) | 22 of 22 emails with every check right in every run: 330 of 330 checks right in all ten runs |
| Model | claude-opus-5-6, chosen over claude-sonnet-5-6 by a rule fixed before ten runs of each: 22.0 against 20.3 of 22 emails right per run ([`docs/decisions/model.md`](docs/decisions/model.md)) |
| Cost | about 1.5 US cents per email (one request), about 15 US cents per run of 22 emails with prompt caching |

**What the perfect score means, and what it doesn't.** The prompt states every
rule of `POLICY.md` and `LABELLING.md`, and the model applies them to these 22
emails every time. It isn't an estimate for new emails: some rules became
precise because one of these emails showed a gap, and 22 emails without an error
still allow an error rate of up to 13% (95% confidence, if they were a random
sample). The next step is a set of new emails.

**CI gate.** GitHub Actions runs on every push, every night and on demand:
generated code check, formatting, type check, tests (vitest), one eval run
against the real API, then the gate. On a push, the eval and the gate run only
when the push changed an eval input: a file under `evals/`, a file the eval
imports as the TypeScript compiler resolves it, or a dependency version. A
docs-only push costs nothing. The gate turns the build red when a check that was right in all
baseline runs is wrong, and gives no verdict on API errors or changed labels.
Checks that were wrong in some or all baseline runs are listed but never decide
a single run. Whether a change made a check better or worse is a ten-run
comparison, judged per check with a fixed table from Fisher's exact test
(one-sided, α = 0.05). A CI run takes about a minute. Demonstrated on 07.10.2026
on a throwaway branch: removing one sentence from a schema field description
made E-10 report a requested delivery date as a response deadline, the urgency
followed, and the gate turned the build red.

## Status

As of 19.12.2026. Built module by module along a self-designed curriculum.

| Module | Content | Status |
|---|---|---|
| 1 | Raw `fetch` against the Anthropic and Gemini HTTP APIs, no SDK: the tool-call loop by hand, token accounting with EUR cost per request, the two providers' token fields compared | done, [first commit](https://github.com/felix-horn/auftragsklaerung/tree/1e3d49e9b46430655098593579184e0a4dbec240) |
| 2 | Structured outputs and schema design | done, tag `module-2` |
| 3 | Evals: `POLICY.md`, golden set, promptfoo, noise measurement, CI gate | done, tag `module-3` |
| 4 | The ERP: ways to use a tool, mock ERP, contract, permission rules, the whole pipeline | done, tag `module-4` |
| 5 | Eval checks per intent type and for deadline presence; rules decided in code; two prompt experiments with diagnosis runs; thinking summaries in the eval; then the whole prompt rewritten from `POLICY.md`, error analysis, and experiments for what still fails | in progress |
| 6 | Retrieval over the company's terms of delivery, returns and warranty: pgvector, hybrid search, recall@k | planned |
| 6b | German reply drafts; an LLM-as-judge rubric in CI | planned |
| 7 | Webhook ingestion, idempotency, retries, dead letters, fallback model | planned |
| 8 | Approval queue in Next.js: approve, edit or reject drafts; trace viewer; cost dashboard; edits become eval cases | planned |
| 9 | Prompt injection, DSGVO, EU AI Act, write-up | planned |
| later | Agent orchestration; an MCP server exposing the ERP functions as tools | planned |

## Repository layout

| Path | Role |
|---|---|
| `src/` | the application: the pipeline (`process-email.ts`), one folder per stage, numbered in pipeline order (`1-extraction/` to `4-urgency-after-lookup/`), and `scripts/` for what `npm run` starts; each file's unit tests next to it |
| `tests/` | tests that run several parts together: the ERP client against the mock ERP (`integration/`), the pipeline with the model and the ERP replaced (`component/`) |
| `evals/` | promptfoo config, custom provider, assertions, golden set, gate, ten-run baseline |
| `mock-erp/` | stand-in for the company's ERP: `node:http`, one JSON file of invented customers and orders, no business rules |
| `contracts/` | the ERP's OpenAPI document, owned by the (imagined) ERP team |
| `docs/` | the business rules (`POLICY.md`) and how they are labelled (`LABELLING.md`), both German; the glossary, the decisions with their reasons, every measured number, the backlog; `docs/README.md` says which file answers what |
| `CLAUDE.md`, `.claude/rules/` | what Claude Code follows: `CLAUDE.md` in every session, each Claude Code rule in `.claude/rules/` when it works on the files the rule names |

Where to read more: business rules in [`docs/POLICY.md`](docs/POLICY.md), how
they are applied to the golden set in [`docs/LABELLING.md`](docs/LABELLING.md),
why things are built this way in [`docs/EXPLANATIONS.md`](docs/EXPLANATIONS.md),
decisions in [`docs/decisions/`](docs/decisions/), measured numbers in
[`docs/measurements.md`](docs/measurements.md), what each word means in
[`docs/GLOSSARY.md`](docs/GLOSSARY.md).

## Running it

Needs Node.js 24 (22.22 or newer works) and npm 11; npm 10 refuses `npm ci` on
this lockfile. An Anthropic API key is needed only for the commands that call
the API.

```sh
git clone https://github.com/felix-horn/auftragsklaerung.git
cd auftragsklaerung
npm ci
cp .env.example .env   # add ANTHROPIC_API_KEY for the API commands
```

| Command | What it does | API |
|---|---|---|
| `npm test` | all tests (vitest): unit, integration, component | no |
| `npm run format` | Prettier formats the code (`format:check` only reports, as CI does) | no |
| `npx tsc --noEmit` | type check | no |
| `npm run golden:check` | validates the golden set | no |
| `npm run golden:coverage` | which golden emails exercise each rule situation, and the gaps | no |
| `npm run eval:report -- evals/baseline/eval-5.5-opus-5-6-repeat10.json` | the ten-run baseline, check by check | no |
| `npm run eval:summaries -- evals/baseline/eval-5.5-opus-5-6-repeat10.json E-16` | one email's answers and the model's thinking summaries, run by run | no |
| `npm run erp`, then `npm run process:golden-email -- E-06 einkauf@kessler-fluidtechnik.example` in a second terminal | one golden email through the whole pipeline, as if sent from that address | 1 request, about 1.5 US cents |
| `npm run eval` | one eval run, as in CI | 42 requests, about 25 US cents (estimated) |
| `npm run eval -- --repeat 10 -o eval-repeat10.json`, then `npm run eval:report -- eval-repeat10.json` | ten runs, as for the baseline, check by check | 220 requests, about 1 US dollar |

`npm run eval` exits with code 100 whenever an email has a wrong check. In CI the
gate decides instead: `npm run eval -- -o eval-result.json`, then
`npm run eval:gate -- eval-result.json`.

## How it is built

Developed with Claude Code in VS Code. `CLAUDE.md` and the Claude Code rules
in `.claude/rules/` are what Claude Code reads between steps; they and
`docs/decisions/` are kept true at every commit. Claude Code shows the diff;
I review it and commit.

## License

ISC, see [LICENSE](LICENSE).

## Contact

Felix Horn, Hamburg · [flx.horn@gmail.com](mailto:flx.horn@gmail.com) ·
[LinkedIn](https://www.linkedin.com/in/felix-horn)
