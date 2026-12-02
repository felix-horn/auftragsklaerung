import { expect, test } from "vitest";
import type { Customer, Order } from "./erp-contract.js";
import {
  revealOrderOnlyToOwner,
  type Erp,
  normaliseOrderNumber,
  normaliseEmailAddress,
  runErpStage,
} from "./erp-stage.js";

// Invented addresses and numbers, from the same invented customers as
// mock-erp/data-schema.test.ts (K-20001 at alpha.example, K-20002 at
// beta.example). None is copied from the golden set, from POLICY.md or from
// mock-erp/data.json.

// R-14: which address is looked up

test("R-14: upper and lower case don't matter: the address is looked up in lower case", () => {
  expect(normaliseEmailAddress("M.Weber@Alpha.example")).toBe(
    "m.weber@alpha.example",
  );
  expect(normaliseEmailAddress("EINKAUF@ALPHA.EXAMPLE")).toBe(
    "einkauf@alpha.example",
  );
});

test("R-14: an address in lower case is looked up unchanged", () => {
  expect(normaliseEmailAddress("bestellung@beta.example")).toBe(
    "bestellung@beta.example",
  );
});

// R-15: which number is looked up

test("R-15: A- plus five digits is looked up as extracted", () => {
  expect(normaliseOrderNumber("A-10001")).toBe("A-10001");
});

test("R-15: five digits without prefix are looked up with A- in front", () => {
  expect(normaliseOrderNumber("10001")).toBe("A-10001");
});

test("R-15: a lower-case prefix or a missing hyphen is looked up as A- plus five digits", () => {
  expect(normaliseOrderNumber("a-10001")).toBe("A-10001");
  expect(normaliseOrderNumber("A10001")).toBe("A-10001");
  expect(normaliseOrderNumber("a10001")).toBe("A-10001");
});

test("R-15: too few or too many digits: not a valid order number", () => {
  expect(normaliseOrderNumber("1000")).toBeNull();
  expect(normaliseOrderNumber("100011")).toBeNull();
  expect(normaliseOrderNumber("A-1000")).toBeNull();
  expect(normaliseOrderNumber("A-100011")).toBeNull();
  expect(normaliseOrderNumber("A100011")).toBeNull();
});

test("R-15: a space or any other character between prefix and digits makes it invalid", () => {
  expect(normaliseOrderNumber("A 10001")).toBeNull();
  expect(normaliseOrderNumber("A- 10001")).toBeNull();
  expect(normaliseOrderNumber("A--10001")).toBeNull();
  expect(normaliseOrderNumber("-10001")).toBeNull();
});

test("R-15: a customer number extracted as an order number is not looked up", () => {
  expect(normaliseOrderNumber("K-20001")).toBeNull();
  expect(normaliseOrderNumber("K20001")).toBeNull();
});

test("R-15: other numbers extracted by mistake are not looked up", () => {
  expect(normaliseOrderNumber("2026-0417")).toBeNull(); // shaped like an invoice number
  expect(normaliseOrderNumber("")).toBeNull();
});

test("limit: any five digits get A-, also a customer number extracted without its prefix", () => {
  expect(normaliseOrderNumber("20001")).toBe("A-20001");
});

// R-16: the outcome per looked-up number. The sender's customer is K-20001.
// A-10001 and A-10002 are its orders, A-10003 belongs to K-20002.

const ownOrderInProgress: Order = {
  orderNumber: "A-10001",
  customerNumber: "K-20001",
  status: "in_progress",
  promisedDeliveryDate: "2026-11-02",
  shippedOn: null,
};

const ownOrderShipped: Order = {
  orderNumber: "A-10002",
  customerNumber: "K-20001",
  status: "shipped",
  promisedDeliveryDate: "2026-10-23",
  shippedOn: "2026-10-20",
};

const otherCustomersOrder: Order = {
  orderNumber: "A-10003",
  customerNumber: "K-20002",
  status: "delivered",
  promisedDeliveryDate: null,
  shippedOn: "2026-10-01",
};

test("R-16: an order of the sender's customer: status, promised date and shipping date", () => {
  expect(
    revealOrderOnlyToOwner("K-20001", {
      kind: "found",
      erpRecord: ownOrderInProgress,
    }),
  ).toEqual({ kind: "order", order: ownOrderInProgress });
  expect(
    revealOrderOnlyToOwner("K-20001", {
      kind: "found",
      erpRecord: ownOrderShipped,
    }),
  ).toEqual({ kind: "order", order: ownOrderShipped });
});

test("R-16: another customer's order is refused, with nothing about the order", () => {
  expect(
    revealOrderOnlyToOwner("K-20001", {
      kind: "found",
      erpRecord: otherCustomersOrder,
    }),
  ).toEqual({ kind: "refused" });
});

test("R-16: a missing order is refused", () => {
  expect(revealOrderOnlyToOwner("K-20001", { kind: "not_found" })).toEqual({
    kind: "refused",
  });
});

test("R-16: another customer's order and a missing order give the same outcome", () => {
  expect(
    revealOrderOnlyToOwner("K-20001", {
      kind: "found",
      erpRecord: otherCustomersOrder,
    }),
  ).toEqual(revealOrderOnlyToOwner("K-20001", { kind: "not_found" }));
});

test("R-16: an unreachable ERP is not a refusal", () => {
  expect(revealOrderOnlyToOwner("K-20001", { kind: "unreachable" })).toEqual({
    kind: "unreachable",
  });
});

test("R-16: the same order is refused for one customer and shown to its owner", () => {
  const orderSearchResult = {
    kind: "found",
    erpRecord: otherCustomersOrder,
  } as const;
  expect(revealOrderOnlyToOwner("K-20001", orderSearchResult)).toEqual({
    kind: "refused",
  });
  expect(revealOrderOnlyToOwner("K-20002", orderSearchResult)).toEqual({
    kind: "order",
    order: otherCustomersOrder,
  });
});

// The whole stage against a fake ERP: an in-memory stand-in with the same
// two lookups as the real one. It matches exactly, like the mock ERP, and
// applies no business rule. Every lookup is noted in `calls`, so a test can
// check what was asked and what wasn't. Addresses and order numbers listed
// in `unreachable` fail as if the ERP were down.

const customers: Customer[] = [
  {
    customerNumber: "K-20001",
    contactEmails: ["einkauf@alpha.example", "m.weber@alpha.example"],
  },
  { customerNumber: "K-20002", contactEmails: ["bestellung@beta.example"] },
];
const orders: Order[] = [
  ownOrderInProgress,
  ownOrderShipped,
  otherCustomersOrder,
];

function fakeErp(unreachable: string[] = []) {
  const calls: string[] = [];
  const erp: Erp = {
    findCustomerByEmailAddress: async (senderEmailAddress) => {
      calls.push(`customer ${senderEmailAddress}`);
      if (unreachable.includes(senderEmailAddress))
        return { kind: "unreachable" };
      const matchingCustomer = customers.find((customer) =>
        customer.contactEmails.includes(senderEmailAddress),
      );
      return matchingCustomer
        ? { kind: "found", erpRecord: matchingCustomer }
        : { kind: "not_found" };
    },
    findOrderByNumber: async (orderNumber) => {
      calls.push(`order ${orderNumber}`);
      if (unreachable.includes(orderNumber)) return { kind: "unreachable" };
      const requestedOrder = orders.find(
        (order) => order.orderNumber === orderNumber,
      );
      return requestedOrder
        ? { kind: "found", erpRecord: requestedOrder }
        : { kind: "not_found" };
    },
  };
  return { erp, calls };
}

test("stage: own order from a registered address", async () => {
  const { erp, calls } = fakeErp();
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@alpha.example",
      extractedOrderNumbers: ["A-10001"],
    },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [
      {
        extractedOrderNumber: "A-10001",
        outcome: { kind: "order", order: ownOrderInProgress },
      },
    ],
  });
  expect(calls).toEqual(["customer m.weber@alpha.example", "order A-10001"]);
});

test("stage R-14: the sender address is looked up in lower case", async () => {
  const { erp, calls } = fakeErp();
  const result = await runErpStage(
    { senderEmailAddress: "M.Weber@Alpha.example", extractedOrderNumbers: [] },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [],
  });
  expect(calls).toEqual(["customer m.weber@alpha.example"]);
});

test("stage R-14: another contact address of the same customer assigns the same customer", async () => {
  const { erp } = fakeErp();
  const result = await runErpStage(
    { senderEmailAddress: "einkauf@alpha.example", extractedOrderNumbers: [] },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [],
  });
});

test("stage R-14, R-15: an unknown sender gets nothing looked up, even for an existing order", async () => {
  const { erp, calls } = fakeErp();
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@freemail.example",
      extractedOrderNumbers: ["A-10001"],
    },
    erp,
  );
  expect(result).toEqual({ kind: "unknown_sender" });
  expect(calls).toEqual(["customer m.weber@freemail.example"]);
});

test("stage R-14: an unreachable ERP at the sender lookup is not an unknown sender", async () => {
  const { erp, calls } = fakeErp(["m.weber@alpha.example"]);
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@alpha.example",
      extractedOrderNumbers: ["A-10001"],
    },
    erp,
  );
  expect(result).toEqual({ kind: "unreachable" });
  expect(calls).toEqual(["customer m.weber@alpha.example"]);
});

test("stage R-15, R-16: one outcome per extracted number, in the order the extraction listed them", async () => {
  const { erp, calls } = fakeErp();
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@alpha.example",
      extractedOrderNumbers: ["10002", "A-10003", "A-19999", "1000"],
    },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [
      {
        extractedOrderNumber: "10002",
        outcome: { kind: "order", order: ownOrderShipped },
      },
      { extractedOrderNumber: "A-10003", outcome: { kind: "refused" } },
      { extractedOrderNumber: "A-19999", outcome: { kind: "refused" } },
      { extractedOrderNumber: "1000", outcome: { kind: "invalid" } },
    ],
  });
  // "1000" is not a valid order number, so it is never sent to the ERP.
  expect(calls).toEqual([
    "customer m.weber@alpha.example",
    "order A-10002",
    "order A-10003",
    "order A-19999",
  ]);
});

test("stage R-16: one unreachable order lookup does not affect the others", async () => {
  const { erp } = fakeErp(["A-10002"]);
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@alpha.example",
      extractedOrderNumbers: ["A-10001", "A-10002"],
    },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [
      {
        extractedOrderNumber: "A-10001",
        outcome: { kind: "order", order: ownOrderInProgress },
      },
      { extractedOrderNumber: "A-10002", outcome: { kind: "unreachable" } },
    ],
  });
});

test("stage: the same order extracted twice is looked up twice: nothing is merged", async () => {
  const { erp, calls } = fakeErp();
  const result = await runErpStage(
    {
      senderEmailAddress: "m.weber@alpha.example",
      extractedOrderNumbers: ["A-10001", "a10001"],
    },
    erp,
  );
  expect(result).toEqual({
    kind: "assigned",
    customerNumber: "K-20001",
    orders: [
      {
        extractedOrderNumber: "A-10001",
        outcome: { kind: "order", order: ownOrderInProgress },
      },
      {
        extractedOrderNumber: "a10001",
        outcome: { kind: "order", order: ownOrderInProgress },
      },
    ],
  });
  expect(calls).toEqual([
    "customer m.weber@alpha.example",
    "order A-10001",
    "order A-10001",
  ]);
});
