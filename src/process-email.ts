import type { LanguageModelUsage } from "ai";
import {
  type Erp,
  type ErpStageResult,
  runErpStage,
} from "./3-erp/erp-stage.js";
import type { EmailExtraction } from "./1-extraction/schema.js";
import {
  deriveMessageUrgency,
  type Urgency,
} from "./2-message-urgency/message-urgency.js";
import { deriveUrgencyAfterLookup } from "./4-urgency-after-lookup/urgency-after-lookup.js";

// The pipeline for one email (CLAUDE.md, Pipeline (Module 4.7)): the
// model's extraction, the urgency of the message, the ERP lookup, and the
// urgency after the lookup.

// The extractor: one email text in, the extraction and the request's
// token usage out. extractEmail in src/1-extraction/extract.ts has this
// shape; tests pass a fake.
export type ExtractEmail = (
  emailText: string,
) => Promise<{ output: EmailExtraction; usage: LanguageModelUsage }>;

// The result for one email. Both urgencies are kept: order data can raise
// the urgency, and the urgency of the message alone stays valid next to
// the raised one (R-17).
export type ProcessedEmail = {
  // What the model extracted from the text. The ERP stage changes nothing
  // in it (POLICY.md, Abgleich mit dem Auftragsbestand).
  extraction: EmailExtraction;
  // Tokens of the extraction request; output tokens include thinking.
  extractionUsage: LanguageModelUsage;
  // The urgency of the message alone: from its escalation signals and its
  // stated deadline, nothing else (R-13).
  messageUrgency: Urgency;
  // The ERP lookup: the customer the sender address belongs to
  // (R-14); if found, for each extracted order number (R-15) the order's
  // data or the reason it is not shown, e.g. another customer's order
  // (R-16). Kept apart from the extraction.
  erpStageResult: ErpStageResult;
  // messageUrgency, raised to at least medium when a shown order's promised
  // delivery date has passed by the lookup day without delivery, or when
  // the email cancels an order not shipped yet (R-17).
  urgencyAfterLookup: Urgency;
};

/**
 * The processing pipeline for one email: its four stages, one after the
 * other:
 * 1. the extraction stage: one model request;
 * 2. the urgency of the message alone, from escalation signals and a
 *    stated deadline (R-13);
 * 3. the ERP stage: the customer found by the sender address (R-14), the
 *    extracted order numbers looked up (R-15), only that customer's orders
 *    shown (R-16);
 * 4. the urgency after the lookup: raised by an overdue promise or a
 *    cancellation before shipping (R-17).
 *
 * Passed in is what a test must be able to replace: the extractor and the
 * ERP, which reach outside this process (an entry point passes
 * extractEmail, src/1-extraction/extract.ts, and the HTTP client,
 * src/3-erp/erp-client.ts; tests pass fakes), and the lookup day, which
 * comes from the clock. The rules of the stages are imported instead
 * (runErpStage, deriveMessageUrgency, deriveUrgencyAfterLookup), so every
 * test of processEmail runs them. The extractor is passed in whole, not
 * only its model: its prompt matters only to the model, whose answer a
 * test fixes anyway. What a fake skips is the schema check on that
 * answer.
 *
 * A failed extraction stops the pipeline: the error from extractEmail
 * comes through unchanged, NoObjectGeneratedError and
 * NoOutputGeneratedError included, and no ERP lookup runs. Lookups that
 * fail are outcomes in erpStageResult, not exceptions (runErpStage).
 */
export async function processEmail(
  input: { emailText: string; senderEmailAddress: string; lookupDate: string },
  dependencies: { extractEmail: ExtractEmail; erp: Erp },
): Promise<ProcessedEmail> {
  const { emailText, senderEmailAddress, lookupDate } = input;
  const { extractEmail, erp } = dependencies;

  // 1. the extraction stage
  const { output: extraction, usage: extractionUsage } =
    await extractEmail(emailText);

  // 2. the urgency of the message alone
  const messageUrgency = deriveMessageUrgency(extraction);

  // 3. the ERP stage
  // The sender address and the extracted order numbers, nothing else:
  // customer numbers from the text never assign the sender (R-14).
  const erpStageResult = await runErpStage(
    { senderEmailAddress, extractedOrderNumbers: extraction.orderNumbers },
    erp,
  );

  // 4. the urgency after the lookup
  const urgencyAfterLookup = deriveUrgencyAfterLookup({
    messageUrgency,
    intents: extraction.intents,
    erpStageResult,
    lookupDate,
  });

  return {
    extraction,
    extractionUsage,
    messageUrgency,
    erpStageResult,
    urgencyAfterLookup,
  };
}
