import type { EmailExtraction } from "../1-extraction/schema.js";

// Stage 2 of the pipeline: the urgency of the message alone (R-13).
// Stage 4, the urgency after the ERP lookup, is in
// src/4-urgency-after-lookup/urgency-after-lookup.ts.
//
// "Why stage 4 is not in this file"
// One folder per stage (src/README.md). Until Module 5.1 there was a
// second reason: the eval ran this file for its urgency check, so every file
// it imported was an eval input, and stage 4's imports from the ERP stage
// would have made every change in src/3-erp/ run the paid eval
// (evals/eval-needed/eval-needed.ts). Since 5.1 the eval runs stage 1 only;
// evals/eval-needed/eval-needed.test.ts fails if a file of stages 2 to 4 becomes an
// eval input again.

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
