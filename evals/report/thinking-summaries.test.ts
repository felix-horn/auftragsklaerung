import { expect, test } from "vitest";
import {
  thinkingSummaryLines,
  type SummaryExport,
} from "./thinking-summaries.js";

// All IDs, answers and summaries below are invented.
const evalExport: SummaryExport = {
  evalId: "eval-xyz-2026-01-01T00:00:00",
  results: {
    results: [
      {
        testIdx: 3,
        failureReason: 2,
        testCase: { description: "E-91" },
        response: null,
      },
      {
        testIdx: 1,
        failureReason: 1,
        testCase: { description: "E-91" },
        response: {
          output: { intents: [{ type: "cancellation", confidence: 0.9 }] },
          tokenUsage: { completion: 90 },
          metadata: {},
        },
      },
      {
        testIdx: 0,
        failureReason: 0,
        testCase: { description: "E-91" },
        response: {
          output: { intents: [{ type: "complaint", confidence: 0.8 }] },
          tokenUsage: { completion: 300 },
          metadata: { thinkingSummary: "Invented summary." },
        },
      },
      {
        testIdx: 4,
        failureReason: 0,
        testCase: { description: "E-91" },
        response: { output: {}, tokenUsage: { completion: 400 } },
      },
      {
        testIdx: 2,
        failureReason: 0,
        testCase: { description: "E-92" },
        response: { output: {}, tokenUsage: { completion: 80 } },
      },
    ],
  },
};

test("lists the runs of one email in run order, with answer and summary or why there is none", () => {
  expect(thinkingSummaryLines(evalExport, "E-91")).toEqual([
    "E-91 in eval-xyz-2026-01-01T00:00:00: 4 run(s), 1 with a thinking summary",
    "",
    "Run 1 (300 output tokens)",
    'Answer: {"intents":[{"type":"complaint","confidence":0.8}]}',
    "Summary: Invented summary.",
    "",
    "Run 2 (90 output tokens)",
    'Answer: {"intents":[{"type":"cancellation","confidence":0.9}]}',
    "Summary: none (the model didn't think)",
    "",
    "Run 3",
    "No answer (ERROR).",
    "",
    "Run 4 (400 output tokens)",
    "Answer: {}",
    "Summary: none (not requested: an export from before 17.12.2026)",
  ]);
});

test("returns undefined for an email the export doesn't hold", () => {
  expect(thinkingSummaryLines(evalExport, "E-99")).toBeUndefined();
});
