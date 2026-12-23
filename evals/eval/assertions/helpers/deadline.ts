// Comparing the model's deadline with a golden label. Used by the eval (3.6),
// never by the pipeline itself.
//
// Presence (null vs. text) is checked separately, before this: a missed or
// invented deadline changes urgency (R-13), a differently quoted one does not.

// Tolerates what does not change the deadline: capital letters, spacing and
// punctuation at the very end. Applied to both sides, so stripping a date's
// final dot ("30.04." -> "30.04") happens on both and cancels out.
export function normaliseDeadline(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?,;:]+$/, "")
    .trim();
}

// True if the model quotes exactly the label's words, after normalising.
// The prompt says how much to quote, as LABELLING.md does: the time expression
// with the word that introduces it. So a word too many is as wrong as one too
// few: "bis Montag nächster Woche" is not "bis Montag".
export function isDeadlineQuoteMatch(
  actual: string,
  expected: string,
): boolean {
  return normaliseDeadline(actual) === normaliseDeadline(expected);
}
