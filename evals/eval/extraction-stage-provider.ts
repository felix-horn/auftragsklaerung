import type { ApiProvider, ProviderResponse } from "promptfoo";
import { NoObjectGeneratedError, NoOutputGeneratedError } from "ai";
import { extractEmail } from "../../src/1-extraction/extract.js";
import { runExtractionStage } from "../../src/1-extraction/extraction-stage.js";

// What the eval measures: the extraction stage, with the real extractor.
// Every email goes through extractEmail,
// with the system prompt, schema and settings from src/,
// and then through the stage's rules in code (R-09 Stufe 1, R-07).
// `prompt` is the filled-in '{{email}}' template from the config, i.e. the email text.
//
// EVAL_MODEL measures another model with everything else unchanged. Without it
// the eval uses the model that extractEmail uses by default. The id names the
// model, so an export says which one it measured.
const evalModel = process.env.EVAL_MODEL || undefined;

export default class ExtractionStageProvider implements ApiProvider {
  id = () => (evalModel ? `extractionStage (${evalModel})` : "extractionStage");

  async callApi(prompt: string): Promise<ProviderResponse> {
    try {
      const { extraction, usage, thinkingSummary } = await runExtractionStage(
        prompt,
        (emailText) => extractEmail(emailText, { model: evalModel }),
      );
      return {
        output: extraction,
        tokenUsage: {
          prompt: usage.inputTokens,
          completion: usage.outputTokens, // includes the thinking tokens
          total: usage.totalTokens,
          // Both are part of `prompt`. Read costs a fraction of the normal
          // price, written a quarter more (extract.ts, "Prompt cache").
          completionDetails: {
            cacheReadInputTokens: usage.inputTokenDetails.cacheReadTokens,
            cacheCreationInputTokens: usage.inputTokenDetails.cacheWriteTokens,
          },
        },
        // Kept in the export as response.metadata.thinkingSummary, for reading
        // what the model weighed when a check fails. No check reads it.
        metadata: { thinkingSummary },
      };
    } catch (error) {
      // The model answered, but not with an answer that fits the schema.
      // That is a result of the extractor, so it has to count as a failed case:
      // the raw answer becomes the output, and the schema assertion fails on it.
      if (NoObjectGeneratedError.isInstance(error)) {
        return { output: error.text ?? "" };
      }
      // The model finished without any answer to check (cut off, refused).
      if (NoOutputGeneratedError.isInstance(error)) {
        return { output: "" };
      }
      // Anything else (missing key, network, rate limit, server error)
      // says nothing about the extractor: an ERROR row, not a failed case.
      return { error: String(error) };
    }
  }
}
