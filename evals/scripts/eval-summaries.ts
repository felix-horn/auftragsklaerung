import { readFileSync } from "node:fs";
import { z } from "zod";
import {
  summaryExportSchema,
  thinkingSummaryLines,
} from "../report/thinking-summaries.js";

// Reads one exported eval and prints, for one golden email, each run's answer
// and the model's thinking summary (evals/report/thinking-summaries.ts).
// Not loaded by promptfoo; no API calls.
// Usage: npm run eval:summaries -- <export.json> <email id>

const [file, emailId] = process.argv.slice(2);
if (!file || !emailId) {
  console.error("Usage: npm run eval:summaries -- <export.json> <email id>");
  process.exit(1);
}
const parsed = summaryExportSchema.safeParse(
  JSON.parse(readFileSync(file, "utf8")),
);
if (!parsed.success) {
  console.error(`${file} is not an export these summaries can read:`);
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}
const lines = thinkingSummaryLines(parsed.data, emailId);
if (!lines) {
  const ids = [
    ...new Set(
      parsed.data.results.results.map((result) => result.testCase.description),
    ),
  ].sort();
  console.error(
    `${file} has no result for ${emailId}. It has: ${ids.join(", ")}`,
  );
  process.exit(1);
}
console.log(lines.join("\n"));
