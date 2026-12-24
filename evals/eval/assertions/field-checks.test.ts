import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { AssertionValueFunctionContext, GradingResult } from "promptfoo";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import {
  emailExtractionSchema,
  type EmailExtraction,
} from "../../../src/1-extraction/schema.js";
import type { GoldenLabels } from "../../golden/case-schema.js";
import { goldenCases } from "../../golden/cases.js";
import * as fields from "./field-checks.js";
import schemaValid from "./schema-valid.js";

// The context promptfoo passes to an assertion. The checks read only
// test.metadata.labels and, for the intent check, config; everything else
// stays empty.
function contextWith(
  labels: unknown,
  config?: Record<string, unknown>,
): AssertionValueFunctionContext {
  return {
    prompt: undefined,
    vars: {},
    test: { description: "E-91", metadata: { labels } },
    logProbs: undefined,
    config,
    provider: undefined,
    providerResponse: undefined,
  };
}

// The checks as evals/eval/promptfooconfig.yaml wires them (defaultTest.assert,
// the only list of checks): the function its value names, called with the
// config it gives. So a misspelt function name fails here, instead of making
// every case of a paid eval an ERROR.
const checkSchema = z.strictObject({
  type: z.literal("javascript"),
  value: z.string(),
  config: z.record(z.string(), z.unknown()).optional(),
  metric: z.string(),
});
type Check = z.infer<typeof checkSchema>;
const configured = z
  .object({ defaultTest: z.object({ assert: z.array(checkSchema) }) })
  .parse(parseYaml(readFileSync("evals/eval/promptfooconfig.yaml", "utf8")))
  .defaultTest.assert;

type Assertion = (
  output: unknown,
  context: AssertionValueFunctionContext,
) => GradingResult;
const modules: Record<string, Record<string, unknown>> = {
  "assertions/field-checks.ts": fields,
  "assertions/schema-valid.ts": { default: schemaValid },
};
function assertionOf(check: Check): Assertion | undefined {
  const [file, name = "default"] = check.value
    .slice("file://".length)
    .split(":");
  const found = modules[file]?.[name];
  return typeof found === "function" ? (found as Assertion) : undefined;
}
const run = (check: Check, output: unknown, labels: unknown) =>
  assertionOf(check)!(output, contextWith(labels, check.config));
const fieldChecks = configured.filter(
  (check) => check.metric !== "schemaValid",
);
const named = (metric: string) =>
  configured.find((check) => check.metric === metric)!;

// The answer a model gives when it matches every label.
function answerMatching(labels: GoldenLabels): EmailExtraction {
  return {
    intents: labels.intents.map((type) => ({ type, confidence: 1 })),
    orderNumbers: labels.orderNumbers,
    customerNumbers: labels.customerNumbers,
    requestedAction: labels.requestedAction,
    deadlineStated: labels.deadlineStated,
    escalationSignals: labels.escalationSignals,
  };
}

// Invented labels with a deadline and an action.
const invented: GoldenLabels = {
  intents: ["order_status"],
  requestedAction: "Liefertermin mitteilen",
  orderNumbers: ["A-10001"],
  customerNumbers: [],
  escalationSignals: [],
  deadlineStated: "bis Montag",
  urgency: "medium",
};

test("every check in the config names an assertion that exists", () => {
  for (const check of configured) {
    expect(assertionOf(check), check.metric).toBeTypeOf("function");
  }
});

test("the config has one intent check per intent type", () => {
  const types = emailExtractionSchema.shape.intents.element.shape.type.options;
  const intentChecks = configured.filter((check) =>
    check.metric.startsWith("intents."),
  );
  expect(intentChecks.map((check) => check.metric)).toEqual(
    types.map((type) => `intents.${type}`),
  );
  for (const check of intentChecks) {
    expect(check.config, check.metric).toEqual({
      intent: check.metric.slice("intents.".length),
    });
  }
});

// Catches a check compared with the wrong label.
for (const { id, labels } of goldenCases) {
  if (labels === null) continue;
  test(`${id}: an answer matching the labels passes every check`, () => {
    for (const check of configured) {
      const result = run(check, answerMatching(labels), labels);
      expect(result.pass, check.metric).toBe(true);
    }
  });
}

test("raw text after a schema failure fails every field check, no throw", () => {
  for (const check of fieldChecks) {
    expect(run(check, '{"intents": [', invented), check.metric).toEqual({
      pass: false,
      score: 0,
      reason: "no valid extraction",
    });
  }
});

test("missing labels throw, so promptfoo reports an ERROR", () => {
  for (const check of fieldChecks) {
    expect(
      () => run(check, answerMatching(invented), undefined),
      check.metric,
    ).toThrow("no labels in metadata");
  }
});

test("a missed or invented deadline or action fails", () => {
  const neither = { deadlineStated: null, requestedAction: null };
  const answerWithBoth = answerMatching(invented);
  const answerWithNeither = { ...answerWithBoth, ...neither };
  const labelsWithNeither = { ...invented, ...neither };
  for (const metric of [
    "deadlineStated",
    "deadlinePresent",
    "requestedAction",
    "requestedActionCount",
  ]) {
    const check = named(metric);
    // Missed: the label has it, the answer does not.
    expect(run(check, answerWithNeither, invented).pass, metric).toBe(false);
    // Invented: the answer has it, the label does not.
    expect(run(check, answerWithBoth, labelsWithNeither).pass, metric).toBe(
      false,
    );
  }
});

test("other wording of a deadline: deadlineStated fails, deadlinePresent passes", () => {
  const answer = { ...answerMatching(invented), deadlineStated: "Montag" };
  expect(run(named("deadlineStated"), answer, invented)).toMatchObject({
    pass: false,
    reason: 'got "Montag", expected "bis Montag"',
  });
  expect(run(named("deadlinePresent"), answer, invented)).toEqual({
    pass: true,
    score: 1,
    reason: 'got "Montag", expected a deadline',
  });
});

test("another number of actions: requestedActionCount fails, requestedAction passes", () => {
  const labels: GoldenLabels = {
    ...invented,
    requestedAction: "Preisliste zusenden; Maßblatt zusenden",
  };
  const wrong = [
    "Preisliste zusenden", // one left out
    "Preisliste zusenden; Maßblatt zusenden; antworten", // one invented
    "Preisliste und Maßblatt zusenden", // two joined
  ];
  for (const requestedAction of wrong) {
    const answer = { ...answerMatching(labels), requestedAction };
    expect(run(named("requestedAction"), answer, labels).pass).toBe(true);
    expect(run(named("requestedActionCount"), answer, labels)).toEqual({
      pass: false,
      score: 0,
      reason: `got "${requestedAction}", expected 2 action(s)`,
    });
  }
});

test("requestedActionCount can't see one action left out and another invented", () => {
  const answer = {
    ...answerMatching(invented),
    requestedAction: "Preisliste zusenden",
  };
  expect(run(named("requestedActionCount"), answer, invented).pass).toBe(true);
});

test("an added intent fails its own check only", () => {
  const labels: GoldenLabels = { ...invented, intents: ["cancellation"] };
  const answer: EmailExtraction = {
    ...answerMatching(labels),
    intents: [
      { type: "cancellation", confidence: 0.95 },
      { type: "complaint", confidence: 0.7 },
    ],
  };
  const wrong = configured
    .filter((check) => check.metric.startsWith("intents."))
    .filter((check) => !run(check, answer, labels).pass)
    .map((check) => check.metric);
  expect(wrong).toEqual(["intents.complaint"]);
  expect(run(named("intents.complaint"), answer, labels).reason).toBe(
    'got ["cancellation","complaint"], expected ["cancellation"]',
  );
});

test("an intent reported twice fails its check", () => {
  const answer: EmailExtraction = {
    ...answerMatching(invented),
    intents: [
      { type: "order_status", confidence: 0.9 },
      { type: "order_status", confidence: 0.6 },
    ],
  };
  expect(run(named("intents.order_status"), answer, invented).pass).toBe(false);
});

test("the intent check without a known intent type throws", () => {
  const answer = answerMatching(invented);
  for (const config of [undefined, {}, { intent: "refund" }]) {
    expect(() => fields.intent(answer, contextWith(invented, config))).toThrow(
      "the intent check needs config: { intent: <intent type> }",
    );
  }
});
