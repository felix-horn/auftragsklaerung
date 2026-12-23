import { readFileSync } from "node:fs";
import { z } from "zod";
import {
  actionRows,
  byEmail,
  checkCounts,
  checkResult,
  confidenceGroupCounts,
  intentRows,
  reportExportSchema,
  runTotals,
  tally,
} from "../report/report.js";

// Reads one exported eval (npx promptfoo export eval <id> -o <file>.json, or
// promptfoo eval -o) and prints what evals/report/report.ts works out: the checks
// not right in every run, the totals per run, and the intents' confidences.
// Not loaded by promptfoo; no API calls.
// Usage: npm run eval:report -- <export.json>

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run eval:report -- <export.json>");
  process.exit(1);
}
const parsed = reportExportSchema.safeParse(
  JSON.parse(readFileSync(file, "utf8")),
);
if (!parsed.success) {
  console.error(`${file} is not an export this report can read:`);
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}
const data = parsed.data;

// The rule from docs/decisions/eval-assertions.md: numbers only from an eval
// without ERRORs. An ERROR has no answer, so its checks have no results.
const errors = data.results.results.filter(
  (result) => result.failureReason === 2,
);
if (errors.length > 0) {
  console.error(
    `${data.evalId} has ${errors.length} ERROR(s). Re-run the whole eval.`,
  );
  process.exit(1);
}

const { sorted, ids, runs, checks, fieldChecks } = byEmail(data);
console.log(`${data.evalId}: ${ids.length} emails, ${runs} run(s) each\n`);

// 1. Every check that was not right in all runs.
const sometimes: string[] = [];
const never: string[] = [];
let always = 0;
for (const { id, check, right, seen } of checkCounts(data)) {
  const line = `${id}  ${check.padEnd(24)} ${String(right).padStart(2)}/${runs}  ${tally(seen)}`;
  if (right === runs) always++;
  else if (right === 0) never.push(line);
  else sometimes.push(line);
}
console.log("Right in some runs, wrong in others (right/runs, answers seen):");
console.log(sometimes.length > 0 ? sometimes.join("\n") : "none");
console.log("\nWrong in every run:");
console.log(never.length > 0 ? never.join("\n") : "none");
console.log(
  `\nRight in every run: ${always} of ${ids.length * checks.length} checks\n`,
);

// 2. Totals per run.
const perRun = runTotals(data);
const cell = (value: number) => String(value).padStart(4);
const label = (text: string) => text.padEnd(24);
console.log(
  `${label("run")}${perRun.map((_, runIndex) => cell(runIndex + 1)).join("")}`,
);
console.log(
  `${label(`field checks right/${ids.length * fieldChecks.length}`)}${perRun.map((totals) => cell(totals.fieldChecksRight)).join("")}`,
);
console.log(
  `${label(`emails right/${ids.length}`)}${perRun.map((totals) => cell(totals.emailsRight)).join("")}`,
);

// All runs together: must equal the boxes in promptfoo view.
console.log("\nAll runs together (compare with the boxes in the view):");
for (const check of checks) {
  const right = sorted.filter(
    (result) => checkResult(result, check).pass,
  ).length;
  console.log(`  ${check.padEnd(24)} ${right}/${sorted.length}`);
}

// 3. The confidence of every intent the model reported, next to the label.
const rows = intentRows(data);
console.log("\nIntents the model reported, lowest confidence first:");
console.log("email intent             in label  reported  confidence");
for (const row of rows) {
  const low = Math.min(...row.confidences).toFixed(2);
  const high = Math.max(...row.confidences).toFixed(2);
  const range =
    row.confidences.length === 0 ? "-" : low === high ? low : `${low}–${high}`;
  const reported = `${row.confidences.length}/${runs}`;
  console.log(
    `${row.id}  ${row.type.padEnd(18)} ${(row.isInLabel ? "yes" : "NO").padEnd(9)} ${reported.padEnd(9)} ${range}`,
  );
}

console.log("\nconfidence  reports  in label  emails");
for (const group of confidenceGroupCounts(rows)) {
  console.log(
    `${group.name.padEnd(11)} ${String(group.reports).padStart(7)}  ${String(group.inLabel).padStart(8)}  ${String(group.emails).padStart(6)}`,
  );
}

// 4. For a person to read: the check doesn't compare the wording.
console.log(
  "\nrequestedAction, every wording. Read it: did the customer ask for each action?",
);
for (const row of actionRows(data)) {
  console.log(`${row.id}  label: ${row.label}`);
  for (const answer of row.answers) console.log(`      ${answer}`);
}
