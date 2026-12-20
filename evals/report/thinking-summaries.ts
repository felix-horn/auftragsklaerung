import { z } from "zod";

// What `npm run eval:summaries` shows for one golden email of an exported
// eval: each run's answer, its output tokens and the model's thinking summary
// (docs/GLOSSARY.md, thinking summary). For reading why a check failed: a
// summary suggests what the model weighed and proves nothing. Exports from
// before 17.12.2026 hold no summaries. scripts/eval-summaries.ts reads the
// file and prints; thinking-summaries.test.ts pins this function.

// Only the parts of the export these lines read.
export const summaryExportSchema = z.object({
  evalId: z.string(),
  results: z.object({
    results: z.array(
      z.object({
        testIdx: z.number(),
        // promptfoo's codes: 0 = all checks passed, 1 = a check failed,
        // 2 = ERROR (no answer)
        failureReason: z.number(),
        testCase: z.object({ description: z.string() }),
        response: z
          .object({
            output: z.unknown().optional(),
            // The output tokens include the thinking: a run without a summary
            // and with as few tokens as the answer alone did not think.
            tokenUsage: z.object({ completion: z.number() }).optional(),
            metadata: z
              .object({ thinkingSummary: z.string().optional() })
              .optional(),
          })
          .nullish(),
      }),
    ),
  }),
});
export type SummaryExport = z.infer<typeof summaryExportSchema>;

/**
 * The lines to print for one email: a heading, then per run (in run order)
 * the output tokens, the answer as one line of JSON and the summary, or a
 * note why there is none: the model didn't think, the export predates the
 * summaries, or the run has no answer.
 * Returns undefined when the export has no result for that email.
 */
export function thinkingSummaryLines(
  evalExport: SummaryExport,
  emailId: string,
): string[] | undefined {
  const runs = evalExport.results.results
    .filter((result) => result.testCase.description === emailId)
    .sort((first, second) => first.testIdx - second.testIdx);
  if (runs.length === 0) return undefined;
  const withSummary = runs.filter(
    (result) => result.response?.metadata?.thinkingSummary,
  ).length;
  const lines = [
    `${emailId} in ${evalExport.evalId}: ${runs.length} run(s), ${withSummary} with a thinking summary`,
  ];
  runs.forEach((result, index) => {
    const tokens = result.response?.tokenUsage?.completion;
    lines.push(
      "",
      `Run ${index + 1}${tokens === undefined ? "" : ` (${tokens} output tokens)`}`,
    );
    if (result.failureReason === 2 || result.response?.output === undefined) {
      lines.push("No answer (ERROR).");
      return;
    }
    lines.push(`Answer: ${JSON.stringify(result.response.output)}`);
    // Since 17.12.2026 the provider always sets metadata; an empty one means
    // no thinking. Before, no metadata at all: summaries weren't requested.
    const metadata = result.response.metadata;
    lines.push(
      `Summary: ${
        metadata === undefined
          ? "none (not requested: an export from before 17.12.2026)"
          : (metadata.thinkingSummary ?? "none (the model didn't think)")
      }`,
    );
  });
  return lines;
}
