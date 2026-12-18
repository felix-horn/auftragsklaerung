import { describe, expect, test } from "vitest";
import {
  type ExtractEmail,
  removeRequestedActionFromSpam,
  runExtractionStage,
} from "./extraction-stage.js";
import type { EmailExtraction } from "./schema.js";

// Invented answers, not taken from the golden set.
const spamAnswer: EmailExtraction = {
  intents: [{ type: "spam", confidence: 0.95 }],
  orderNumbers: [],
  customerNumbers: [],
  requestedAction: "Auf das Angebot antworten",
  deadlineStated: null,
  escalationSignals: [],
};

const orderStatusAnswer: EmailExtraction = {
  intents: [{ type: "order_status", confidence: 0.95 }],
  orderNumbers: ["K-20001"],
  customerNumbers: [],
  requestedAction: "Liefertermin nennen",
  deadlineStated: null,
  escalationSignals: [],
};

const usage = {
  inputTokens: 1,
  outputTokens: 1,
  totalTokens: 2,
} as Awaited<ReturnType<ExtractEmail>>["usage"];

describe("removeRequestedActionFromSpam (R-07)", () => {
  test("Werbung gets no requested action, even where it asks for one", () => {
    expect(removeRequestedActionFromSpam(spamAnswer).requestedAction).toBe(
      null,
    );
  });

  test("Werbung next to another category gets none either", () => {
    const answer = {
      ...spamAnswer,
      intents: [
        { type: "spam" as const, confidence: 0.9 },
        { type: "purchase_inquiry" as const, confidence: 0.6 },
      ],
    };
    expect(removeRequestedActionFromSpam(answer).requestedAction).toBe(null);
  });

  test("any other message keeps its requested action", () => {
    expect(removeRequestedActionFromSpam(orderStatusAnswer)).toEqual(
      orderStatusAnswer,
    );
  });
});

describe("runExtractionStage", () => {
  test("applies both rules to the extractor's answer and passes the usage on", async () => {
    const extractEmail: ExtractEmail = async () => ({
      output: { ...orderStatusAnswer, intents: spamAnswer.intents },
      usage,
    });

    const result = await runExtractionStage(
      "Werbung mit K-20001",
      extractEmail,
    );

    expect(result.extraction.orderNumbers).toEqual([]);
    expect(result.extraction.customerNumbers).toEqual(["K-20001"]);
    expect(result.extraction.requestedAction).toBe(null);
    expect(result.usage).toBe(usage);
  });

  test("passes the thinking summary on unchanged", async () => {
    const extractEmail: ExtractEmail = async () => ({
      output: orderStatusAnswer,
      usage,
      thinkingSummary: "Invented summary: the customer asks for a date.",
    });

    const result = await runExtractionStage(
      "Wann kommt K-20001?",
      extractEmail,
    );

    expect(result.thinkingSummary).toBe(
      "Invented summary: the customer asks for a date.",
    );
  });
});
