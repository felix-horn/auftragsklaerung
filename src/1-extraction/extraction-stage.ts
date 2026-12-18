import type { LanguageModelUsage } from "ai";
import { assignIdentifiersByPrefix } from "./prefix-assignment.js";
import type { EmailExtraction } from "./schema.js";

// The extractor: one email text in, the model's answer, the request's
// token usage and the thinking summary out (extract.ts, "Thinking
// summary"). extractEmail in extract.ts has this shape; tests pass a fake.
export type ExtractEmail = (emailText: string) => Promise<{
  output: EmailExtraction;
  usage: LanguageModelUsage;
  thinkingSummary?: string;
}>;

/**
 * The extraction stage: the extractor's answer, finished by the rules that
 * code can decide without reading the email (docs/decisions/pipeline.md,
 * Code or model):
 * - its order and customer numbers sorted by prefix
 *   (assignIdentifiersByPrefix, R-09 Stufe 1);
 * - no requested action for Werbung (removeRequestedActionFromSpam, R-07).
 * The result is the extraction, which the eval checks and the later stages
 * use. The usage and the thinking summary pass through unchanged.
 *
 * The extractor is passed in, because it reaches outside this process (the
 * model request); the rules are imported, so every test of the pipeline runs
 * them. The same split as in the ERP stage: rules in our code, the outside
 * call passed in.
 *
 * An error from the extractor comes through unchanged.
 */
export async function runExtractionStage(
  emailText: string,
  extractEmail: ExtractEmail,
): Promise<{
  extraction: EmailExtraction;
  usage: LanguageModelUsage;
  thinkingSummary?: string;
}> {
  const { output, usage, thinkingSummary } = await extractEmail(emailText);
  const withSortedNumbers = { ...output, ...assignIdentifiersByPrefix(output) };
  return {
    extraction: removeRequestedActionFromSpam(withSortedNumbers),
    usage,
    thinkingSummary,
  };
}

/**
 * R-07: a message of the category Werbung (`spam`) gets no requested action,
 * even where it asks for something explicitly („Antworten Sie für Details“).
 * The category is already in the extraction, so the rule needs no reading of
 * the email. Applies whenever `spam` is among the intents.
 */
export function removeRequestedActionFromSpam(
  extraction: EmailExtraction,
): EmailExtraction {
  const isSpam = extraction.intents.some((intent) => intent.type === "spam");
  return isSpam ? { ...extraction, requestedAction: null } : extraction;
}
