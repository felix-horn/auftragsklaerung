import type { GoldenLabels } from "../../evals/golden/case-schema.js";
import type { OrderOutcome } from "../../src/3-erp/erp-stage.js";
import type { Urgency } from "../../src/2-message-urgency/message-urgency.js";

// Policy cases, the acceptance cases of the stages after the extraction:
// golden emails, each sent from a given address and looked up on a given day,
// with the result the pipeline must return for it,
// decided by the policy owner from POLICY.md.
// The policy owner is the owner of POLICY.md (.github/CODEOWNERS),
// not the code's author.
// This file holds no test:
// tests/component/process-email-against-policy-cases.test.ts
// runs each case through `processEmail`
// and compares the result with the case's expected result.
//
// "A policy case"
// One golden email,
// a copy of its golden labels, which stand in for the model's answer,
// an invented sender address,
// a fixed lookup day,
// the rules of POLICY.md that decide its result,
// and the result the pipeline must return for it:
// the urgency of the message, the sender's customer,
// each order number with its outcome,
// and the urgency after the lookup (R-13 to R-17).
// One email can serve several cases:
// E-06 is sent from
// the order's customer,
// from another customer
// and from an unknown address.
//
// "The lookup day"
// Fixed per case, never today's date:
// whether a promised delivery date is overdue (R-17) depends on it.

// The rules the stages after the extraction apply:
// the urgency of the message (R-13), the ERP stage (R-14 to R-16)
// and the urgency after the lookup (R-17).
type PolicyRule = "R-13" | "R-14" | "R-15" | "R-16" | "R-17";

export type ExpectedResult = {
  // R-13: the urgency of the message alone, before the lookup, from its
  // escalation signals and a stated deadline; the email's golden urgency
  // label.
  messageUrgency: Urgency;
  // R-14: the customer the sender address belongs to; null if it belongs to
  // none, and then nothing is looked up (R-15).
  customerNumber: string | null;
  // R-15 and R-16: one entry per extracted order number.
  // lookedUpOrderNumber is the number as looked up, with "A-" added where
  // R-15 adds it (an invalid number stays as extracted: it is never looked
  // up); outcome is the code value for what the clerk sees: "order" (the
  // order's data), "refused" („Kein Auftrag mit dieser Nummer für diesen
  // Kunden.“) or "invalid" („Keine gültige Auftragsnummer.“).
  orders: {
    lookedUpOrderNumber: string;
    outcome: Exclude<OrderOutcome["kind"], "unreachable">;
  }[];
  // R-17: the urgency after the lookup.
  urgencyAfterLookup: Urgency;
};

export type PolicyCase = {
  name: string;
  goldenCaseId: string;
  // Stage 1, replaced: the email's golden labels, which the test passes on
  // as the extractor's answer. All but urgency, which is
  // `expected.messageUrgency`. A copy, so that a case can be read without
  // evals/golden/cases.ts; the test checks it against that file.
  goldenLabels: Omit<GoldenLabels, "urgency">;
  senderEmailAddress: string;
  lookupDate: string;
  // For each rule that decides a value of `expected`: what it decides for
  // this case.
  rules: Partial<Record<PolicyRule, string>>;
  // Decided by the policy owner. null: not decided yet, and the test skips
  // the case.
  expected: ExpectedResult | null;
};

// "Why the policy owner decides the expected results"
// A test only catches the mistakes its expected values don't share,
// and expected values carry the reading of POLICY.md
// of whoever wrote them.
// The code's author writes the stages' code and its other tests
// (src/2-message-urgency/message-urgency.test.ts, src/3-erp/erp-stage.test.ts,
// src/4-urgency-after-lookup/urgency-after-lookup.test.ts,
// tests/component/process-email.test.ts).
// If the author misread a rule,
// the code and those tests would share the misreading, and pass.
// So the expected results here come from the policy owner:
// from POLICY.md, never from running the code.
// Rewriting the code can't move one,
// just as rewording the prompt can't move a golden label.
// Values copied from the code's output would make this a snapshot test,
// which notices that a result changed, never that it is wrong.
//
// "Deterministic is not the same as right"
// The stages after the extraction give the same result every time.
// That decides how they are checked:
// by tests (one run, pass or fail),
// not by an eval like the model (repeated runs, statistics).
// It doesn't decide whether the result is right:
// a misreading of POLICY.md gives the same wrong result on every run.
//
// "Why the cases run on every change, not once"
// The first comparison of the two readings found a gap in POLICY.md:
// the policy owner's first reading of "E-06 from an unknown address"
// looked A-44821 up and refused it;
// R-15 says nothing is looked up, and R-14 now says so too (v1.10, v1.11).
// Since then the cases guard against edits.
// When the code's author changes the code of a rule,
// the author changes their own tests along with it:
// they hold the author's reading.
// Only the policy owner changes the expected results here,
// so they still hold the policy owner's reading.
// A failing case is never made to pass by changing its expected result.
//
// "An example" (04.12.2026, in a scratch copy)
// R-15 was changed to need the "A" prefix
// (LOOKUP_FORM in src/3-erp/erp-stage.ts),
// so a bare 52880 no longer counted as an order number.
// Four tests failed:
// three in src/3-erp/erp-stage.test.ts, written by the code's author,
// and "E-08 from the order's customer"
// (52880 "invalid" instead of A-52880 "order").
// tests/component/process-email.test.ts passed:
// it only uses A-10001.
// Had the author believed the new reading,
// the author would have changed those three tests along with the code,
// and E-08 would have been the only failing test:
// the only one that sends the question to the policy owner.
//
// "Two readers, whether the author is a person or an AI assistant"
// The cases are needed because the code's author
// and the policy owner are two readers of POLICY.md.
// Were they one person,
// these cases would add nothing to that person's own tests:
// like the urgency tests on the golden labels,
// which passed by construction because R-13 was written from the function
// (docs/decisions/eval-comparison.md),
// they could catch drift, never a misreading.
export const policyCases: PolicyCase[] = [
  {
    name: "E-06 from the order's customer",
    goldenCaseId: "E-06",
    goldenLabels: {
      intents: ["order_status"],
      requestedAction: "Versandstatus mitteilen",
      orderNumbers: ["A-44821"],
      customerNumbers: [],
      escalationSignals: [],
      deadlineStated: null,
    },
    senderEmailAddress: "einkauf@kessler-fluidtechnik.example",
    lookupDate: "2026-11-19",
    rules: {
      "R-13": "no escalation signal, no deadline: low",
      "R-14": "the sender address is a contact address of K-51320",
      "R-15": "A-44821 is looked up",
      "R-16": "A-44821 is K-51320's order: the clerk sees its data",
      "R-17":
        "A-44821 is in progress and was promised for 2026-11-06, which has passed: raised to medium",
    },
    expected: {
      messageUrgency: "low",
      customerNumber: "K-51320",
      orders: [{ lookedUpOrderNumber: "A-44821", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
  {
    name: "E-06 from another customer",
    goldenCaseId: "E-06",
    goldenLabels: {
      intents: ["order_status"],
      requestedAction: "Versandstatus mitteilen",
      orderNumbers: ["A-44821"],
      customerNumbers: [],
      escalationSignals: [],
      deadlineStated: null,
    },
    senderEmailAddress: "bestellung@wendt-maschinenbau.example",
    lookupDate: "2026-11-19",
    rules: {
      "R-13": "no escalation signal, no deadline: low",
      "R-14": "the sender address is a contact address of K-58047",
      "R-15": "A-44821 is looked up",
      "R-16":
        "A-44821 is K-51320's order, not K-58047's: „Kein Auftrag mit dieser Nummer für diesen Kunden.“",
      "R-17":
        "a refused lookup gives no order data, so A-44821's passed promise raises nothing: stays low",
    },
    expected: {
      messageUrgency: "low",
      customerNumber: "K-58047",
      orders: [{ lookedUpOrderNumber: "A-44821", outcome: "refused" }],
      urgencyAfterLookup: "low",
    },
  },
  {
    name: "E-06 from an unknown address",
    goldenCaseId: "E-06",
    goldenLabels: {
      intents: ["order_status"],
      requestedAction: "Versandstatus mitteilen",
      orderNumbers: ["A-44821"],
      customerNumbers: [],
      escalationSignals: [],
      deadlineStated: null,
    },
    senderEmailAddress: "info@unbekannt.example",
    lookupDate: "2026-11-19",
    rules: {
      "R-13": "no escalation signal, no deadline: low",
      "R-14":
        "the sender address belongs to no customer: „Absender ist keinem Kunden zugeordnet.“",
      "R-15":
        "for a sender without a customer nothing is looked up, A-44821 neither",
      "R-17": "no order data: stays low",
    },
    expected: {
      messageUrgency: "low",
      customerNumber: null,
      orders: [],
      urgencyAfterLookup: "low",
    },
  },
  {
    name: "E-08 from the order's customer",
    goldenCaseId: "E-08",
    goldenLabels: {
      intents: ["cancellation"],
      requestedAction:
        "Bestellung teilweise stornieren; Stornierung bestätigen",
      orderNumbers: ["52880"],
      customerNumbers: ["66017"],
      escalationSignals: [],
      deadlineStated: "bis Freitag",
    },
    senderEmailAddress: "einkauf@moorfeld-armaturen.example",
    lookupDate: "2026-11-19",
    rules: {
      "R-13": "a deadline, „bis Freitag“: medium",
      "R-14":
        "the sender address is a contact address of K-63370; „Kundennummer 66017“ in the text assigns nobody",
      "R-15": "52880, extracted without prefix, is looked up as A-52880",
      "R-16": "A-52880 is K-63370's order: the clerk sees its data",
      "R-17":
        "a cancellation (of part of the order counts too), and A-52880 is in progress, not shipped: at least medium, which the message already is",
    },
    expected: {
      messageUrgency: "medium",
      customerNumber: "K-63370",
      orders: [{ lookedUpOrderNumber: "A-52880", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
  {
    name: "E-16 from the order's customer",
    goldenCaseId: "E-16",
    goldenLabels: {
      intents: ["cancellation"],
      requestedAction: "Bestellung stornieren; Rücksendeetikett zusenden",
      orderNumbers: ["A-52140"],
      customerNumbers: ["K-90233"],
      escalationSignals: [],
      deadlineStated: null,
    },
    senderEmailAddress: "purchasing@halvorsen-hydraulics.example",
    lookupDate: "2026-11-19",
    rules: {
      "R-13": "no escalation signal, no deadline: low",
      "R-14":
        "the sender address is a contact address of K-58316; „Kundennr. K-90233“ in the text assigns nobody",
      "R-15": "A-52140 is looked up",
      "R-16": "A-52140 is K-58316's order: the clerk sees its data",
      "R-17":
        "a cancellation, and A-52140 is in progress, not shipped: raised to medium (its promise, 2026-12-03, hasn't passed)",
    },
    expected: {
      messageUrgency: "low",
      customerNumber: "K-58316",
      orders: [{ lookedUpOrderNumber: "A-52140", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
];
