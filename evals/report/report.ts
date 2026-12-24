import { z } from "zod";
import {
  emailExtractionSchema,
  type EmailExtraction,
} from "../../src/1-extraction/schema.js";
import { actionCount } from "../eval/assertions/helpers/compare.js";
import { goldenLabelsSchema } from "../golden/case-schema.js";

// What the report says about an exported eval run with --repeat:
// 1. per check (one assertion on one email, such as E-16
//    intents.cancellation): in how many runs it was right, and the answers
//    it saw;
// 2. the totals of each run;
// 3. the confidence of every intent the model reported, next to the label;
// 4. every wording of requestedAction, next to the label, for a person to read.
// It grades nothing itself: pass/fail and the answers are what the
// assertions stored in the eval, and the names of the checks come from there
// too (the config is the only list). scripts/eval-report.ts reads the file
// and prints; report.test.ts pins these functions.

// Only the parts of the export the report reads.
export const reportExportSchema = z.object({
  evalId: z.string(),
  results: z.object({
    results: z.array(
      z.object({
        testIdx: z.number(),
        // promptfoo's codes: 0 = all checks passed, 1 = a check failed,
        // 2 = ERROR (no answer to check)
        failureReason: z.number(),
        testCase: z.object({
          description: z.string(),
          metadata: z.object({ labels: goldenLabelsSchema }),
        }),
        gradingResult: z
          .object({
            componentResults: z.array(
              z.object({
                assertion: z.object({ metric: z.string() }),
                pass: z.boolean(),
                reason: z.string(),
              }),
            ),
          })
          .nullish(),
        // The model's answer as the provider passed it on. Section 3 parses
        // it with the extraction schema to read the confidences.
        response: z.object({ output: z.unknown().optional() }).nullish(),
      }),
    ),
  }),
});
export type ReportExport = z.infer<typeof reportExportSchema>;
type Result = ReportExport["results"]["results"][number];

// The results grouped by email. promptfoo numbers the results (testIdx) so
// that the repeats of one email follow each other: E-01 run 1 … run 10, then
// E-02 run 1 … run 10, … Sorted by testIdx, each email's results are in run
// order. Throws if an email has a different number of runs than the others.
export function byEmail(evalExport: ReportExport) {
  const sorted = [...evalExport.results.results].sort(
    (first, second) => first.testIdx - second.testIdx,
  );
  const ids = [
    ...new Set(sorted.map((result) => result.testCase.description)),
  ].sort();
  const runsOf = (id: string) =>
    sorted.filter((result) => result.testCase.description === id);
  const runs = runsOf(ids[0]).length;
  for (const id of ids) {
    if (runsOf(id).length !== runs) {
      throw new Error(`${id}: ${runsOf(id).length} results, not ${runs}`);
    }
  }
  // The checks in the order of the config, as stored with the first result.
  // The field checks are all but schemaValid, which has no label: 15 per
  // email since Module 5.6. Older numbers in docs/measurements.md count 7
  // (until 5.1), then 14.
  const checks = (sorted[0].gradingResult?.componentResults ?? []).map(
    (component) => component.assertion.metric,
  );
  const fieldChecks = checks.filter((check) => check !== "schemaValid");
  return { sorted, ids, runs, runsOf, checks, fieldChecks };
}

// What the check saw: the part of its reason before ", expected". The checks
// write their reasons as `got <answer>, expected <label>`
// (eval/assertions/field-checks.ts, graded); report.test.ts fails if that changes.
// Lists are sorted, because the checks ignore order. requestedAction and
// deadlinePresent compare only present or null, and requestedActionCount only
// the number of actions, so no wording is shown.
export function answerSeen(check: string, reason: string): string {
  const seen = /^got (.*), expected /.exec(reason)?.[1] ?? reason;
  if (check === "requestedAction") {
    return seen === "null" ? "null" : "an action";
  }
  if (check === "requestedActionCount") {
    // The answer as the check wrote it, or "no valid extraction".
    if (seen === reason) return seen;
    return `${actionCount(JSON.parse(seen))} action(s)`;
  }
  if (check === "deadlinePresent") {
    return seen === "null" ? "null" : "a deadline";
  }
  if (seen.startsWith("[")) return JSON.stringify(JSON.parse(seen).sort());
  return seen;
}

export function checkResult(result: Result, check: string) {
  const storedComponent = result.gradingResult?.componentResults.find(
    (component) => component.assertion.metric === check,
  );
  if (!storedComponent) {
    throw new Error(
      `${result.testCase.description}: no stored result for ${check}`,
    );
  }
  return {
    pass: storedComponent.pass,
    seen: answerSeen(check, storedComponent.reason),
  };
}

// "[] 6×, …": each different answer with how often it came, most often
// first.
export function tally(values: string[]): string {
  return tallyLines(values).join(", ");
}
function tallyLines(values: string[]): string[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts]
    .sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
    .map(([answer, count]) => `${answer} ${count}×`);
}

// 1. Every check of every email: in how many runs it was right, and what it
//    saw in each run.
export function checkCounts(evalExport: ReportExport) {
  const { ids, runsOf, checks } = byEmail(evalExport);
  return ids.flatMap((id) =>
    checks.map((check) => {
      const results = runsOf(id).map((result) => checkResult(result, check));
      return {
        id,
        check,
        right: results.filter((result) => result.pass).length,
        seen: results.map((result) => result.seen),
      };
    }),
  );
}

// 2. Totals per run: run k is the k-th result of every email.
export function runTotals(evalExport: ReportExport) {
  const { ids, runs, runsOf, fieldChecks } = byEmail(evalExport);
  return Array.from({ length: runs }, (_, runIndex) => {
    const results = ids.map((id) => runsOf(id)[runIndex]);
    const fieldChecksRight = results
      .flatMap((result) =>
        fieldChecks.map((check) => checkResult(result, check).pass),
      )
      .filter(Boolean).length;
    const emailsRight = results.filter(
      (result) => result.failureReason === 0,
    ).length;
    return { fieldChecksRight, emailsRight };
  });
}

// 3. The confidence of every intent the model reported, next to the label.
//    One row per email and intent type: is the type in the label, and with
//    which confidences did the model report it (one per run that reported
//    it). Labelled types start with an empty list, so an intent the model
//    never reported shows up. Lowest confidence first; a never reported
//    type counts as lowest of all.
type IntentType = EmailExtraction["intents"][number]["type"];
export type IntentRow = {
  id: string;
  type: IntentType;
  isInLabel: boolean;
  confidences: number[];
};
export function intentRows(evalExport: ReportExport): IntentRow[] {
  const { ids, runsOf } = byEmail(evalExport);
  const rows: IntentRow[] = [];
  for (const id of ids) {
    const results = runsOf(id);
    const labelled = results[0].testCase.metadata.labels.intents;
    const confidences = new Map<IntentType, number[]>(
      labelled.map((type) => [type, []]),
    );
    for (const result of results) {
      const answer = emailExtractionSchema.safeParse(result.response?.output);
      if (!answer.success) continue; // no valid extraction: no confidences
      for (const intent of answer.data.intents) {
        const seen = confidences.get(intent.type) ?? [];
        confidences.set(intent.type, [...seen, intent.confidence]);
      }
    }
    for (const [type, values] of confidences) {
      rows.push({
        id,
        type,
        isInLabel: labelled.includes(type),
        confidences: values,
      });
    }
  }
  const lowest = (row: IntentRow) =>
    row.confidences.length > 0 ? Math.min(...row.confidences) : -1;
  return rows.sort(
    (first, second) =>
      lowest(first) - lowest(second) || first.id.localeCompare(second.id),
  );
}

// The same reports grouped by confidence. "emails" counts the different
// emails behind a group: ten runs of one email are not ten new cases.
export const confidenceGroups = [
  { name: "below 0.5", from: 0, to: 0.5 },
  { name: "0.5–0.59", from: 0.5, to: 0.6 },
  { name: "0.6–0.69", from: 0.6, to: 0.7 },
  { name: "0.7–0.79", from: 0.7, to: 0.8 },
  { name: "0.8–0.89", from: 0.8, to: 0.9 },
  { name: "0.9–1.0", from: 0.9, to: 1.01 },
];
export function confidenceGroupCounts(rows: IntentRow[]) {
  return confidenceGroups.map((group) => {
    // One entry per report in this group, each carrying the row it came from.
    const reports = rows.flatMap((row) =>
      row.confidences
        .filter(
          (confidence) => confidence >= group.from && confidence < group.to,
        )
        .map(() => row),
    );
    return {
      name: group.name,
      reports: reports.length,
      inLabel: reports.filter((row) => row.isInLabel).length,
      emails: new Set(reports.map((row) => row.id)).size,
    };
  });
}

// 4. Every wording of requestedAction, most frequent first, next to the label.
//    The check compares only whether there is an action, so an invented action
//    next to a real one passes it. Emails where both the label and every answer
//    are null are left out: there is nothing to read.
export type ActionRow = { id: string; label: string | null; answers: string[] };
export function actionRows(evalExport: ReportExport): ActionRow[] {
  const { ids, runsOf } = byEmail(evalExport);
  return ids.flatMap((id) => {
    const results = runsOf(id);
    const label = results[0].testCase.metadata.labels.requestedAction;
    // An answer that doesn't fit the schema has no action to read.
    const actions = results.map((result) => {
      const parsed = emailExtractionSchema.safeParse(result.response?.output);
      return parsed.success ? parsed.data.requestedAction : "(invalid answer)";
    });
    if (label === null && actions.every((action) => action === null)) return [];
    const answers = tallyLines(actions.map((action) => action ?? "null"));
    return [{ id, label, answers }];
  });
}
