import { expect, test } from "vitest";
import type { AssertionValueFunctionContext } from "promptfoo";
import type { EmailExtraction } from "../../src/1-extraction/schema.js";
import type { GoldenLabels } from "../golden/case-schema.js";
import * as checks from "../eval/assertions/field-checks.js";
import {
  actionRows,
  answerSeen,
  byEmail,
  checkCounts,
  confidenceGroupCounts,
  intentRows,
  runTotals,
  tally,
  type ReportExport,
} from "./report.js";

// All emails, labels and answers below are invented.
const labels: GoldenLabels = {
  intents: ["cancellation"],
  requestedAction: "Auftrag stornieren",
  orderNumbers: ["A-10001"],
  customerNumbers: [],
  escalationSignals: [],
  deadlineStated: "bis Montag",
  urgency: "medium",
};
const context = (intent?: string): AssertionValueFunctionContext => ({
  prompt: undefined,
  vars: {},
  test: { description: "E-91", metadata: { labels } },
  logProbs: undefined,
  config: intent ? { intent } : undefined,
  provider: undefined,
  providerResponse: undefined,
});
const answer: EmailExtraction = {
  intents: [
    { type: "complaint", confidence: 0.7 },
    { type: "cancellation", confidence: 0.95 },
  ],
  requestedAction: "Bestellung stornieren",
  orderNumbers: ["A-10002", "A-10001"],
  customerNumbers: [],
  escalationSignals: [],
  deadlineStated: "Montag",
};

// answerSeen reads the answer out of the reason a check wrote. The reasons
// here come from the checks themselves, so a reworded reason fails this
// test instead of making the report show wrong answers.
test("answerSeen reads what each kind of check saw", () => {
  const seen = (check: string, reason: string) => answerSeen(check, reason);
  expect(
    seen("orderNumbers", checks.orderNumbers(answer, context()).reason),
  ).toBe('["A-10001","A-10002"]');
  expect(
    seen("requestedAction", checks.requestedAction(answer, context()).reason),
  ).toBe("an action");
  expect(
    seen(
      "requestedActionCount",
      checks.requestedActionCount(
        { ...answer, requestedAction: "Bestellung stornieren; antworten" },
        context(),
      ).reason,
    ),
  ).toBe("2 action(s)");
  expect(
    seen(
      "requestedActionCount",
      checks.requestedActionCount("no JSON", context()).reason,
    ),
  ).toBe("no valid extraction");
  expect(
    seen("deadlineStated", checks.deadlineStated(answer, context()).reason),
  ).toBe('"Montag"');
  expect(
    seen("deadlinePresent", checks.deadlinePresent(answer, context()).reason),
  ).toBe("a deadline");
  expect(
    seen(
      "intents.complaint",
      checks.intent(answer, context("complaint")).reason,
    ),
  ).toBe('["cancellation","complaint"]');
  const withoutAction = { ...answer, requestedAction: null };
  expect(
    seen(
      "requestedAction",
      checks.requestedAction(withoutAction, context()).reason,
    ),
  ).toBe("null");
});

test("tally: each answer with its count, most often first", () => {
  expect(tally(["[]", '["A-1"]', '["A-1"]'])).toBe('["A-1"] 2×, [] 1×');
});

// An export with two invented emails and two runs each. E-92's orderNumbers
// is wrong in run 2. testIdx follows promptfoo: an email's runs one after
// the other.
function result(
  id: string,
  testIdx: number,
  isOrderRight: boolean,
  intents: EmailExtraction["intents"],
) {
  const component = (metric: string, pass: boolean, reason: string) => ({
    assertion: { metric },
    pass,
    reason,
  });
  return {
    testIdx,
    failureReason: isOrderRight ? 0 : 1,
    testCase: { description: id, metadata: { labels } },
    gradingResult: {
      componentResults: [
        component("schemaValid", true, "valid"),
        component(
          "orderNumbers",
          isOrderRight,
          `got ${isOrderRight ? '["A-10001"]' : "[]"}, expected ["A-10001"]`,
        ),
      ],
    },
    response: { output: { ...answer, intents } },
  };
}
const cancellation = { type: "cancellation" as const, confidence: 0.9 };
const evalExport: ReportExport = {
  evalId: "eval-invented",
  results: {
    results: [
      result("E-92", 2, true, [cancellation]),
      result("E-91", 0, true, [cancellation]),
      result("E-92", 3, false, [
        { type: "cancellation", confidence: 0.8 },
        { type: "complaint", confidence: 0.55 },
      ]),
      result("E-91", 1, true, [cancellation]),
    ],
  },
};

test("checkCounts: per email and check, right runs and answers seen", () => {
  expect(checkCounts(evalExport)).toEqual([
    { id: "E-91", check: "schemaValid", right: 2, seen: ["valid", "valid"] },
    {
      id: "E-91",
      check: "orderNumbers",
      right: 2,
      seen: ['["A-10001"]', '["A-10001"]'],
    },
    { id: "E-92", check: "schemaValid", right: 2, seen: ["valid", "valid"] },
    {
      id: "E-92",
      check: "orderNumbers",
      right: 1,
      seen: ['["A-10001"]', "[]"],
    },
  ]);
});

test("runTotals: field checks right and emails right, run by run", () => {
  expect(runTotals(evalExport)).toEqual([
    { fieldChecksRight: 2, emailsRight: 2 },
    { fieldChecksRight: 1, emailsRight: 1 },
  ]);
});

test("intentRows: lowest confidence first, label next to it", () => {
  const rows = intentRows(evalExport);
  expect(rows.map((row) => [row.id, row.type, row.isInLabel])).toEqual([
    ["E-92", "complaint", false],
    ["E-92", "cancellation", true],
    ["E-91", "cancellation", true],
  ]);
  expect(rows[1].confidences).toEqual([0.9, 0.8]);
  const groups = confidenceGroupCounts(rows);
  expect(groups.find((group) => group.name === "0.5–0.59")).toEqual({
    name: "0.5–0.59",
    reports: 1,
    inLabel: 0,
    emails: 1,
  });
});

// The check only sees "an action" both times; a person reading the wordings
// sees that the second answer invents one.
test("actionRows: every wording next to the label, none where nobody has one", () => {
  const withActions = structuredClone(evalExport);
  const answers: Record<string, (string | null)[]> = {
    "E-91": [null, null],
    "E-92": ["Auftrag stornieren", "Auftrag stornieren; Gutschrift ausstellen"],
  };
  for (const entry of withActions.results.results) {
    const id = entry.testCase.description;
    entry.response = {
      output: { ...answer, requestedAction: answers[id].shift() },
    };
    if (id === "E-91") {
      entry.testCase.metadata.labels = { ...labels, requestedAction: null };
    }
  }
  expect(actionRows(withActions)).toEqual([
    {
      id: "E-92",
      label: "Auftrag stornieren",
      answers: [
        "Auftrag stornieren 1×",
        "Auftrag stornieren; Gutschrift ausstellen 1×",
      ],
    },
  ]);
});

test("an email with fewer runs than the others throws", () => {
  const short = structuredClone(evalExport);
  short.results.results.pop();
  expect(() => byEmail(short)).toThrow("E-92: 2 results, not 1");
});
