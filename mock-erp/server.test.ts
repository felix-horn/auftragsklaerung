import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { z } from "zod";
import {
  FindCustomerByEmail200Response,
  FindCustomerByEmail400Response,
  FindCustomerByEmail404Response,
  GetOrder200Response,
  GetOrder404Response,
} from "./generated/erp-api.js";
import type { MockErpData } from "./data-schema.js";
import { createMockErp } from "./server.js";

// The mock ERP's answers against the ERP's contract: for every answer the
// OpenAPI document lists (contracts/erp-api.json), the mock must send
// that status, JSON, and a body the generated Zod schema accepts. The last
// test checks that every answer the document lists has a case here. A real
// HTTP connection on this machine, no network beyond it, no API call.
//
// Invented customer and order records, the same invented customers as data-schema.test.ts.
// None is copied from the golden set, from POLICY.md or from
// mock-erp/data.json.
const data: MockErpData = {
  customers: [
    {
      customerNumber: "K-20001",
      contactEmails: ["einkauf@alpha.example", "m.weber@alpha.example"],
    },
  ],
  orders: [
    {
      orderNumber: "A-10001",
      customerNumber: "K-20001",
      status: "in_progress",
      promisedDeliveryDate: "2026-11-02",
      shippedOn: null,
    },
    {
      orderNumber: "A-10003",
      customerNumber: "K-20001",
      status: "delivered",
      promisedDeliveryDate: null,
      shippedOn: "2026-10-01",
    },
  ],
};

const server = createMockErp(data);
let baseUrl = "";

beforeAll(async () => {
  // The mock prints one line per request (server.ts); keep the test
  // output free of them.
  vi.spyOn(console, "log").mockImplementation(() => {});
  // Port 0: the system picks a free port, so the test never collides with
  // a mock ERP started by `npm run erp` on 4100.
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  vi.restoreAllMocks();
});

// "The answers under test"
// One entry per request. `documented` names the answer it checks,
// as contracts/erp-api.json lists it: method, path template, status.
// Two entries may check the same answer (two kinds of order below).
// The last test compares these names with the document,
// so an answer the ERP team adds fails until an entry checks it.
type AnswerCase = {
  name: string;
  documented: { method: "GET"; path: string; status: number };
  request: string;
  schema: z.ZodType;
};

const answerCases: AnswerCase[] = [
  {
    name: "GET /customers with a registered address: 200, a Customer",
    documented: { method: "GET", path: "/customers", status: 200 },
    request: "/customers?email=m.weber%40alpha.example",
    schema: FindCustomerByEmail200Response,
  },
  {
    name: "GET /customers with an unknown address: 404, the documented text",
    documented: { method: "GET", path: "/customers", status: 404 },
    request: "/customers?email=nobody%40alpha.example",
    schema: FindCustomerByEmail404Response,
  },
  {
    name: "GET /customers without email: 400, an ErrorResponse",
    documented: { method: "GET", path: "/customers", status: 400 },
    request: "/customers",
    schema: FindCustomerByEmail400Response,
  },
  {
    name: "GET /orders/{orderNumber}, an order in progress: 200, an Order",
    documented: { method: "GET", path: "/orders/{orderNumber}", status: 200 },
    request: "/orders/A-10001",
    schema: GetOrder200Response,
  },
  {
    name: "GET /orders/{orderNumber}, a delivered order: 200, an Order",
    documented: { method: "GET", path: "/orders/{orderNumber}", status: 200 },
    request: "/orders/A-10003",
    schema: GetOrder200Response,
  },
  {
    name: "GET /orders/{orderNumber} with an unknown number: 404, the documented text",
    documented: { method: "GET", path: "/orders/{orderNumber}", status: 404 },
    request: "/orders/A-99999",
    schema: GetOrder404Response,
  },
];

// One request, and what the contract says about its answer: that status,
// JSON, and a body the generated schema accepts.
test.for(answerCases)("$name", async (answerCase) => {
  const { documented, request, schema } = answerCase;
  // The request must fit the path it claims to check:
  // "/orders/{orderNumber}" accepts "/orders/A-10001".
  const pathPattern = new RegExp(
    `^${documented.path.replace(/\{[^}]+\}/g, "[^/]+")}$`,
  );
  expect(new URL(request, baseUrl).pathname).toMatch(pathPattern);

  const response = await fetch(`${baseUrl}${request}`, {
    method: documented.method,
  });
  expect(response.status).toBe(documented.status);
  expect(response.headers.get("content-type")).toBe("application/json");
  const result = schema.safeParse(await response.json());
  expect(result.error?.issues ?? []).toEqual([]);
});

// "Every documented answer has a test"
// The cases above are written by hand,
// so a new answer in a new version of the document
// (a lookup, a status code) would otherwise go untested.
// Fails on an answer without a case ("-" in vitest's diff, expected
// from the document) and on a case for an answer the document no longer
// lists ("+").
test("every answer in contracts/erp-api.json has a case above, and no case checks an answer it doesn't list", () => {
  const documentedAnswers = listDocumentedAnswers(
    JSON.parse(
      readFileSync(
        new URL("../contracts/erp-api.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  const testedAnswers = [
    ...new Set(
      answerCases.map(
        ({ documented }) =>
          `${documented.method} ${documented.path} ${documented.status}`,
      ),
    ),
  ].sort();
  expect(testedAnswers).toEqual(documentedAnswers);
});

// The OpenAPI fields this test reads: per path, the operations
// (keys named after an HTTP method) and their responses.
// A path item may hold other keys (`parameters`, `summary`): skipped.
const httpMethods = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
];
const openApiPathsSchema = z.object({
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
});
const operationSchema = z.object({
  responses: z.record(z.string(), z.unknown()),
});

/**
 * Every answer an OpenAPI document lists, as "GET /orders/{orderNumber} 404",
 * sorted. A `default` response appears as "… default".
 */
function listDocumentedAnswers(document: unknown): string[] {
  const { paths } = openApiPathsSchema.parse(document);
  const answers: string[] = [];
  for (const [path, pathItem] of Object.entries(paths)) {
    for (const [key, operation] of Object.entries(pathItem)) {
      if (!httpMethods.includes(key)) continue;
      const { responses } = operationSchema.parse(operation);
      for (const status of Object.keys(responses)) {
        answers.push(`${key.toUpperCase()} ${path} ${status}`);
      }
    }
  }
  return answers.sort();
}
