import type { AssertionValueFunctionContext, GradingResult } from "promptfoo";
import { z } from "zod";
import {
  emailExtractionSchema,
  type EmailExtraction,
} from "../../../src/1-extraction/schema.js";
import {
  goldenLabelsSchema,
  type GoldenLabels,
} from "../../golden/case-schema.js";
import { actionCount, hasSameItems, intentTypes } from "./helpers/compare.js";
import { isDeadlineQuoteMatch } from "./helpers/deadline.js";

// The checks on the fields of the answer, one assertion each.
// The config loads each one by name (file://assertions/field-checks.ts:orderNumbers)
// and gives it a metric, so promptfoo counts the results check by check.
// Most compare one labelled field and are named after it. Three are not:
// intent is a narrower check of intents (one type at a time), deadlinePresent
// a coarser one of deadlineStated, requestedActionCount a finer one of
// requestedAction (docs/GLOSSARY.md).
// The comparison rules are in docs/decisions/eval-comparison.md.

type FieldCheck = (
  extraction: EmailExtraction,
  labels: GoldenLabels,
) => GradingResult;

// Turns a comparison of one field into a promptfoo assertion function.
// The two checks every field needs are done here, once.
function fieldAssertion(check: FieldCheck) {
  return (
    output: unknown,
    context: AssertionValueFunctionContext,
  ): GradingResult => {
    // 1. The labels arrive as test metadata (golden-tests.ts), which promptfoo
    //    types as `any`; safeParse checks them and gives back their type.
    //    Missing labels are a problem of the harness, not a result of the
    //    extractor, so this throws and promptfoo reports an ERROR.
    const labels = goldenLabelsSchema.safeParse(context.test.metadata?.labels);
    if (!labels.success) {
      throw new Error(`${context.test.description}: no labels in metadata`);
    }

    // 2. A schema failure is a result of the extractor: the output is then the
    //    model's raw text, and every field counts as wrong. This returns a
    //    failed result instead of throwing, because a throw would make the
    //    case an ERROR and remove it from every field's count.
    const extraction = emailExtractionSchema.safeParse(output);
    if (!extraction.success) {
      return { pass: false, score: 0, reason: "no valid extraction" };
    }

    return check(extraction.data, labels.data);
  };
}

// Score 1 for a match, 0 for a miss. The reason shows both sides, so the
// web view explains every result without opening the output.
function graded(
  hasPassed: boolean,
  got: string,
  expected: string,
): GradingResult {
  return {
    pass: hasPassed,
    score: hasPassed ? 1 : 0,
    reason: `got ${got}, expected ${expected}`,
  };
}

// Quotes strings and keeps brackets and null, so the reason shows the value
// exactly as the model returned it.
const show = (value: unknown) => JSON.stringify(value);

function sameItems(got: readonly string[], expected: readonly string[]) {
  return graded(hasSameItems(got, expected), show(got), show(expected));
}

// One check per intent type, so that "is cancellation right?" is a check of
// its own while another intent of the same email is wrong (Module 5.1). The
// config runs it once per type, names the type in `config: { intent: … }` and
// the metric `intents.<type>`. Right when the answer reports the type exactly
// as often as the label does: once or not at all. So all eight are right
// exactly when the whole list matches. The reason shows both lists.
const intentType = emailExtractionSchema.shape.intents.element.shape.type;
const intentConfigSchema = z.object({ intent: intentType });

function intentCheck(type: z.infer<typeof intentType>) {
  return fieldAssertion((extraction, labels) => {
    const got = intentTypes(extraction.intents);
    const reported = got.filter((gotType) => gotType === type).length;
    const labelled = labels.intents.includes(type) ? 1 : 0;
    return graded(reported === labelled, show(got), show(labels.intents));
  });
}

export function intent(
  output: unknown,
  context: AssertionValueFunctionContext,
): GradingResult {
  // A missing or misspelt type is a problem of the config, not a result of
  // the extractor, so this throws and promptfoo reports an ERROR.
  const config = intentConfigSchema.safeParse(context.config);
  if (!config.success) {
    throw new Error(
      `${context.test.description}: the intent check needs config: { intent: <intent type> }`,
    );
  }
  return intentCheck(config.data.intent)(output, context);
}

// Whether there is an action at all: present vs. null, not the wording.
export const requestedAction = fieldAssertion((extraction, labels) => {
  const got = extraction.requestedAction;
  const expected = labels.requestedAction;
  const hasPassed = (got === null) === (expected === null);
  return graded(hasPassed, show(got), expected === null ? "null" : "an action");
});

// Whether the answer names as many actions as the label. Finer than
// requestedAction: it also sees an action left out, invented next to a real
// one, or joined with another by "und". It can't see one left out and another
// invented in the same answer; a person reads the wordings for that
// (npm run eval:report, last part).
export const requestedActionCount = fieldAssertion((extraction, labels) => {
  const got = extraction.requestedAction;
  const expected = actionCount(labels.requestedAction);
  return graded(
    actionCount(got) === expected,
    show(got),
    `${expected} action(s)`,
  );
});

export const orderNumbers = fieldAssertion((extraction, labels) =>
  sameItems(extraction.orderNumbers, labels.orderNumbers),
);

export const customerNumbers = fieldAssertion((extraction, labels) =>
  sameItems(extraction.customerNumbers, labels.customerNumbers),
);

export const escalationSignals = fieldAssertion((extraction, labels) =>
  sameItems(extraction.escalationSignals, labels.escalationSignals),
);

// Presence first, then the wording when both sides have a deadline. The
// finest of the deadline checks: deadlinePresent below compares presence only.
function deadlineMatches(got: string | null, expected: string | null) {
  if (got === null && expected === null) return true; // neither has one
  if (got === null || expected === null) return false; // missed or invented
  return isDeadlineQuoteMatch(got, expected);
}

export const deadlineStated = fieldAssertion((extraction, labels) => {
  const got = extraction.deadlineStated;
  const expected = labels.deadlineStated;
  return graded(deadlineMatches(got, expected), show(got), show(expected));
});

// Whether there is a deadline at all, whatever its wording: what stage 2
// (deriveMessageUrgency, R-13) reads of this field. Coarser than
// deadlineStated, so it wobbles less and is guarded where the wording
// wobbles (E-08, E-12). Replaced the urgency check in Module 5.1
// (docs/decisions/eval-assertions.md). As in requestedAction, the reason
// shows the answer and only whether the label has one.
export const deadlinePresent = fieldAssertion((extraction, labels) => {
  const got = extraction.deadlineStated;
  const expected = labels.deadlineStated;
  const hasPassed = (got === null) === (expected === null);
  return graded(
    hasPassed,
    show(got),
    expected === null ? "null" : "a deadline",
  );
});
