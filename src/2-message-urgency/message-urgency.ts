import type { EmailExtraction } from "../1-extraction/schema.js";

// Stage 2 of the pipeline: the urgency of the message alone (R-13).
// Stage 4, the urgency after the ERP lookup, is in
// src/4-urgency-after-lookup/urgency-after-lookup.ts.
//
// "Why stage 4 is not in this file"
// The eval runs this file for its urgency check,
// so every file it imports is an eval input,
// and a push that changes one runs the paid eval (evals/eval-inputs.ts).
// Stage 4 imports the ERP stage's types; here, they would make
// every change in src/3-erp/ run the eval, though the eval never runs it.
// So this file imports nothing from stage 3 or 4;
// evals/eval-inputs.test.ts fails if it does.

/**
 * The urgency scale, from low to high. Stage 2 gives the urgency of the
 * message; stage 4 can raise it (src/4-urgency-after-lookup/urgency-after-lookup.ts).
 */
export type Urgency = "low" | "medium" | "high";

/**
 * The urgency of the message alone, from its escalation signals and a
 * stated deadline (R-13). Reads only those two fields, so it accepts
 * anything that has them: the model's full output or a golden label.
 */
export function deriveMessageUrgency(
  input: Pick<EmailExtraction, "escalationSignals" | "deadlineStated">,
): Urgency {
  const { escalationSignals, deadlineStated } = input;
  if (
    escalationSignals.includes("production_halt") ||
    escalationSignals.includes("legal_threat") ||
    escalationSignals.includes("threat_to_cancel")
  ) {
    return "high";
  }
  if (deadlineStated !== null || escalationSignals.includes("repeat_contact")) {
    return "medium";
  }
  return "low";
}
