import { expect, test } from "vitest";
import { goldenCases } from "../../evals/golden/cases.js";
import { deriveMessageUrgency } from "./message-urgency.js";

// Every labelled golden case: the labelled signals and deadline must give the
// labelled urgency. Labels are read from cases.ts, never copied into this file.
for (const goldenCase of goldenCases) {
  const { labels } = goldenCase;
  if (labels === null) continue; // not yet labelled: nothing to compare

  test(`${goldenCase.id}: urgency from labelled signals and deadline`, () => {
    expect(deriveMessageUrgency(labels)).toBe(labels.urgency);
  });
}

// An example in the urgency rule (R-13): "Eine wiederholte
// Kontaktaufnahme mit Frist bleibt mittel."
// No golden case has exactly this combination. Invented input, not from the golden set.
test("R-13: repeated contact with a deadline stays medium", () => {
  const urgency = deriveMessageUrgency({
    escalationSignals: ["repeat_contact"],
    deadlineStated: "spätestens am 12.06.",
  });
  expect(urgency).toBe("medium");
});
