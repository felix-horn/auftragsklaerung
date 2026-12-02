import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import type { LanguageModelUsage } from "ai";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { goldenCases } from "../../evals/golden/cases.js";
import { mockErpDataSchema } from "../../mock-erp/data-schema.js";
import { createMockErp } from "../../mock-erp/server.js";
import { createErpClient, type ErpProblem } from "../../src/erp-client.js";
import { normaliseOrderNumber } from "../../src/erp-stage.js";
import { type ProcessedEmail, processEmail } from "../../src/process-email.js";
import type { EmailExtraction } from "../../src/schema.js";
import { pipelineCases } from "./pipeline-cases.js";

// Each case of tests/component/pipeline-cases.ts through the whole pipeline:
// processEmail, our HTTP client and the mock ERP with mock-erp/data.json,
// with the golden email's labels in place of the model's answer. So a
// failure here is never the model's: the code and the expected outcome read
// POLICY.md differently (settle it against POLICY.md), or the seed lacks a
// record. What the model gets wrong is the extraction eval's job
// (npm run eval). Not an end-to-end test: it starts at processEmail, not
// where an email arrives, and the model is replaced (CLAUDE.md, ERP stage).

const data = mockErpDataSchema.parse(
  JSON.parse(
    readFileSync(new URL("../../mock-erp/data.json", import.meta.url), "utf8"),
  ),
);
const mockErp = createMockErp(data);
let baseUrl = "";

beforeAll(async () => {
  // The mock ERP logs every request (mock-erp/server.ts); silenced here, as
  // in tests/integration/erp-client.test.ts.
  vi.spyOn(console, "log").mockImplementation(() => {});
  await new Promise<void>((resolve) =>
    mockErp.listen(0, "127.0.0.1", resolve),
  );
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

// What processEmail returned, in the shape of an expected outcome. An order
// lookup the ERP didn't answer keeps its kind, "unreachable", which no
// expected outcome has. Orders are sorted by number on both sides: their
// order means nothing.
function outcomeOf(processed: ProcessedEmail) {
  const { erpStageResult } = processed;
  const orders =
    erpStageResult.kind === "assigned"
      ? erpStageResult.orders.map((lookup) => ({
          lookedUp:
            normaliseOrderNumber(lookup.extractedOrderNumber) ??
            lookup.extractedOrderNumber,
          outcome: lookup.outcome.kind,
        }))
      : [];
  return {
    customerNumber:
      erpStageResult.kind === "assigned" ? erpStageResult.customerNumber : null,
    orders: sortedByNumber(orders),
    urgencyAfterLookup: processed.urgencyAfterLookup,
  };
}

function sortedByNumber<Lookup extends { lookedUp: string }>(
  orders: Lookup[],
): Lookup[] {
  return [...orders].sort((first, second) =>
    first.lookedUp.localeCompare(second.lookedUp),
  );
}

test("the pipeline cases have unique names", () => {
  const names = pipelineCases.map((pipelineCase) => pipelineCase.name);
  expect(new Set(names).size).toBe(names.length);
});

for (const pipelineCase of pipelineCases) {
  const { name, goldenCaseId, senderEmailAddress, lookupDate, expected } =
    pipelineCase;
  if (expected === null) {
    test.skip(`${name}: no expected outcome yet`, () => {});
    continue;
  }

  test(name, async () => {
    const goldenCase = goldenCases.find(
      (candidate) => candidate.id === goldenCaseId,
    );
    const labels = goldenCase?.labels;
    if (!goldenCase || !labels) {
      throw new Error(`${goldenCaseId} is not a labelled golden case`);
    }
    const extraction: EmailExtraction = {
      intents: labels.intents.map((type) => ({ type, confidence: 1 })),
      requestedAction: labels.requestedAction,
      orderNumbers: labels.orderNumbers,
      customerNumbers: labels.customerNumbers,
      escalationSignals: labels.escalationSignals,
      deadlineStated: labels.deadlineStated,
    };

    // Any problem the client reports means the mock ERP didn't answer as
    // expected: a fault in this test's setup, not an outcome.
    const problems: ErpProblem[] = [];
    const processed = await processEmail(
      { emailText: goldenCase.email, senderEmailAddress, lookupDate },
      {
        extractEmail: async () => ({ output: extraction, usage }),
        erp: createErpClient({
          baseUrl,
          reportProblem: (problem) => problems.push(problem),
        }),
      },
    );

    expect(problems).toEqual([]);
    expect(outcomeOf(processed)).toEqual({
      ...expected,
      orders: sortedByNumber(expected.orders),
    });
  });
}
