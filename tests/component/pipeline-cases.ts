import type { OrderOutcome } from "../../src/erp-stage.js";
import type { Urgency } from "../../src/urgency.js";

// Pipeline cases: a golden email, sent from a given address and looked up
// on a fixed day, and what the pipeline must return for it under POLICY.md
// R-14 to R-17. tests/component/pipeline-cases.test.ts runs each case
// through processEmail against the mock ERP with mock-erp/data.json, with
// the email's golden labels in place of the model's answer: no API call.
//
// The expected outcomes are labels too: decided by Felix from POLICY.md and
// the seed, never by running the code (CLAUDE.md, ERP stage, Test data).
// null = not yet decided; the test skips the case. The lookup day is fixed
// per case, never today's date, because whether a promise is overdue
// (R-17) depends on it.
//
// An expected outcome, invented (K-12345 and A-12345 are in no file):
//   expected: {
//     customerNumber: "K-12345",
//     orders: [{ lookedUp: "A-12345", outcome: "refused" }],
//     urgencyAfterLookup: "low",
//   },

export type ExpectedOutcome = {
  // R-14: the customer the sender address belongs to; null if it belongs to
  // none, and then nothing is looked up (R-15).
  customerNumber: string | null;
  // R-15 and R-16: one entry per extracted order number. lookedUp is the
  // number as looked up, with "A-" added where R-15 adds it; outcome is the
  // code value for what the clerk sees: "order" (the order's data),
  // "refused" („Kein Auftrag mit dieser Nummer für diesen Kunden.“) or
  // "invalid" („Keine gültige Auftragsnummer.“).
  orders: {
    lookedUp: string;
    outcome: Exclude<OrderOutcome["kind"], "unreachable">;
  }[];
  // R-17: the urgency after the lookup.
  urgencyAfterLookup: Urgency;
};

export type PipelineCase = {
  name: string;
  goldenCaseId: string;
  senderEmailAddress: string;
  lookupDate: string;
  expected: ExpectedOutcome | null;
};

export const pipelineCases: PipelineCase[] = [
  {
    name: "E-06 from the order's customer",
    goldenCaseId: "E-06",
    senderEmailAddress: "einkauf@kessler-fluidtechnik.example",
    lookupDate: "2026-11-19",
    expected: {
      customerNumber: "K-51320",
      orders: [{ lookedUp: "A-44821", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
  {
    name: "E-06 from another customer",
    goldenCaseId: "E-06",
    senderEmailAddress: "bestellung@wendt-maschinenbau.example",
    lookupDate: "2026-11-19",
    expected: {
      customerNumber: "K-58047",
      orders: [{ lookedUp: "A-44821", outcome: "refused" }],
      urgencyAfterLookup: "low",
    },
  },
  {
    name: "E-06 from an unknown address",
    goldenCaseId: "E-06",
    senderEmailAddress: "info@unbekannt.example",
    lookupDate: "2026-11-19",
    expected: {
      customerNumber: null,
      orders: [],
      urgencyAfterLookup: "low",
    },
  },
  {
    name: "E-08 from the order's customer",
    goldenCaseId: "E-08",
    senderEmailAddress: "einkauf@moorfeld-armaturen.example",
    lookupDate: "2026-11-19",
    expected: {
      customerNumber: "K-63370",
      orders: [{ lookedUp: "A-52880", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
  {
    name: "E-16 from the order's customer",
    goldenCaseId: "E-16",
    senderEmailAddress: "purchasing@halvorsen-hydraulics.example",
    lookupDate: "2026-11-19",
    expected: {
      customerNumber: "K-58316",
      orders: [{ lookedUp: "A-52140", outcome: "order" }],
      urgencyAfterLookup: "medium",
    },
  },
];
