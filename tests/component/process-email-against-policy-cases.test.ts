import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { LanguageModelUsage } from "ai";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { goldenCases } from "../../evals/golden/cases.js";
import { mockErpDataSchema } from "../../mock-erp/data-schema.js";
import { createMockErp } from "../../mock-erp/server.js";
import {
  createErpClient,
  type ErpProblem,
} from "../../src/3-erp/erp-client.js";
import { normaliseOrderNumber } from "../../src/3-erp/erp-stage.js";
import { type ProcessedEmail, processEmail } from "../../src/process-email.js";
import type { EmailExtraction } from "../../src/1-extraction/schema.js";
import { policyCases } from "./policy-acceptance-cases.js";

// The policy test:
// runs each policy case through `processEmail`
// and compares the result with the case's expected result
// (`PolicyCase.expected` in tests/component/policy-acceptance-cases.ts).
// The policy owner decided the expected results from POLICY.md;
// that file says why.
//
// "What runs for real"
// Stages 2 to 4 of `processEmail`, the deterministic ones:
// 2. the urgency of the message,
// 3. the ERP stage, with our HTTP client and the mock ERP
//    (mock-erp/data.json),
// 4. the urgency after the lookup.
// Stage 1's extractor is replaced:
// `processEmail` needs an extractor,
// and stages 2 to 4 read the extraction
// (`intents`, `orderNumbers`, `escalationSignals`, `deadlineStated`).
// So a fake extractor returns the case's golden labels
// instead of calling the model,
// and no model answer can move a result.
// The stage's sorting by prefix still runs; the labels follow R-09 already,
// so it leaves them as they are.
// The email text is passed along, but nothing reads it.
// No API call.
//
// "When a case fails"
// It is never the model's fault: no model runs here.
// Either the code and the expected result read POLICY.md differently
// (settle it against POLICY.md),
// or mock-erp/data.json lacks a customer or order record,
// or a golden label changed and the case still shows the old one
// (the test says so).
// Never change an expected result just to make the test pass.
// What the model gets wrong is the extraction eval's job (npm run eval).
//
// "Compared with tests/component/process-email.test.ts"
// That file runs the same deterministic stages,
// but with invented customer and order records, a fake ERP instead of the mock,
// and expected values written by the code's author.
// It checks which stage's result goes where.
// This file checks the code's reading of POLICY.md against the policy owner's.
//
// "Not an end-to-end test"
// It starts at `processEmail`, not where an email arrives,
// and the model is replaced (docs/decisions/erp-stage.md).

const data = mockErpDataSchema.parse(
  JSON.parse(
    readFileSync(new URL("../../mock-erp/data.json", import.meta.url), "utf8"),
  ),
);
const mockErp = createMockErp(data);
let baseUrl = "";

// The test starts its own mock ERP,
// the same server code and seed as `npm run erp`, on a free port (port 0).
// Not ERP_BASE_URL from .env, as src/scripts/process-golden-email.ts uses:
// `npm test` and CI then need no .env
// and no mock running in another terminal,
// and a busy port 4100 can't get in the way.
// The port is known only once the server listens,
// so baseUrl is set here.
beforeAll(async () => {
  // The mock ERP logs every request (mock-erp/server.ts); silenced here, as
  // in tests/integration/erp-client.test.ts.
  vi.spyOn(console, "log").mockImplementation(() => {});
  await new Promise<void>((resolve) => mockErp.listen(0, "127.0.0.1", resolve));
  const { port } = mockErp.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await new Promise((resolve) => mockErp.close(resolve));
});

// No model request is made, so there are no tokens to count.
const usage: LanguageModelUsage = {
  inputTokens: 0,
  inputTokenDetails: {
    noCacheTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
  },
  outputTokens: 0,
  outputTokenDetails: { textTokens: 0, reasoningTokens: 0 },
  totalTokens: 0,
};

/**
 * Takes what `processEmail` returned and returns a value in the shape of an
 * `ExpectedResult`, so that `toEqual` can compare the two. It keeps:
 * 1. `messageUrgency`: the urgency of the message alone (R-13);
 * 2. `customerNumber` from `erpStageResult`: the sender's customer, or null
 *    when the sender belongs to no customer or the ERP was unreachable
 *    (R-14);
 * 3. `orders` from `erpStageResult`: per extracted order number the number
 *    as looked up ("A-" added, R-15; an invalid number as extracted) and
 *    only the kind of its outcome, sorted by number, since their order
 *    means nothing;
 * 4. `urgencyAfterLookup`.
 * The extraction, the tokens and the order's data are dropped. An order
 * lookup the ERP didn't answer keeps its kind, "unreachable", which no
 * `ExpectedResult` has, so the comparison fails.
 */
function reduceProcessedEmailToExpectedResult(processedEmail: ProcessedEmail) {
  const { erpStageResult } = processedEmail;
  const orders =
    erpStageResult.kind === "assigned"
      ? erpStageResult.orders.map((lookup) => ({
          lookedUpOrderNumber:
            normaliseOrderNumber(lookup.extractedOrderNumber) ??
            lookup.extractedOrderNumber,
          outcome: lookup.outcome.kind,
        }))
      : [];
  return {
    messageUrgency: processedEmail.messageUrgency,
    customerNumber:
      erpStageResult.kind === "assigned" ? erpStageResult.customerNumber : null,
    orders: sortedByNumber(orders),
    urgencyAfterLookup: processedEmail.urgencyAfterLookup,
  };
}

function sortedByNumber<Lookup extends { lookedUpOrderNumber: string }>(
  orders: Lookup[],
): Lookup[] {
  return [...orders].sort((first, second) =>
    first.lookedUpOrderNumber.localeCompare(second.lookedUpOrderNumber),
  );
}

test("the policy cases have unique names", () => {
  const names = policyCases.map((policyCase) => policyCase.name);
  expect(new Set(names).size).toBe(names.length);
});

// One test per policy case, named by its name ($name).
// A case whose expected result is not decided yet is skipped;
// the `return` tells TypeScript that `expected` is not null after it.
test.for(policyCases)(
  "$name",
  async (
    // The policy case this test runs: one entry of policyCases.
    { goldenCaseId, goldenLabels, senderEmailAddress, lookupDate, expected },
    // vitest's test context, which vitest passes to every test. Its `skip`
    // ends this test as skipped, not passed or failed: the output marks it
    // ↓ with the reason given, e.g. "[no expected result yet]".
    { skip },
  ) => {
    if (expected === null) {
      return skip("no expected result yet");
    }

    const goldenCase = goldenCases.find(
      (candidate) => candidate.id === goldenCaseId,
    );
    if (!goldenCase?.labels) {
      throw new Error(`${goldenCaseId} is not a labelled golden case`);
    }
    // The case shows a copy of these labels, all but urgency (that is
    // `expected.messageUrgency`). A label changed in evals/golden/cases.ts
    // fails here, instead of the case running with its old copy.
    expect(
      goldenLabels,
      `the golden labels of ${goldenCaseId} changed: copy them into the case, and the policy owner decides its expected result again`,
    ).toEqual({
      intents: goldenCase.labels.intents,
      requestedAction: goldenCase.labels.requestedAction,
      orderNumbers: goldenCase.labels.orderNumbers,
      customerNumbers: goldenCase.labels.customerNumbers,
      escalationSignals: goldenCase.labels.escalationSignals,
      deadlineStated: goldenCase.labels.deadlineStated,
    });

    // Stage 1's extractor, replaced: it answers with the case's golden
    // labels. Each intent gets confidence 1, since labels have none.
    const extractorAnswer: EmailExtraction = {
      ...goldenLabels,
      intents: goldenLabels.intents.map((type) => ({ type, confidence: 1 })),
    };

    // Any problem the client reports means the mock ERP didn't answer as
    // expected: a fault in this test's setup, not a result.
    const problems: ErpProblem[] = [];
    const processedEmail = await processEmail(
      { emailText: goldenCase.email, senderEmailAddress, lookupDate },
      {
        extractEmail: async () => ({ output: extractorAnswer, usage }),
        erp: createErpClient({
          baseUrl,
          reportProblem: (problem) => problems.push(problem),
        }),
      },
    );

    expect(problems).toEqual([]);
    expect(reduceProcessedEmailToExpectedResult(processedEmail)).toEqual({
      ...expected,
      orders: sortedByNumber(expected.orders),
    });
  },
);
