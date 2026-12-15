import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { mock } from "bun:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";
import { PaymentError } from "@nexload-sdk/payment";

import { SESSION_COOKIE } from "../../shared/lib/session-cookie.util";
import { signSession } from "../../shared/lib/session.util";

type Call = { input: unknown; operation: string };
type Stub = (input: unknown) => Promise<unknown>;

const calls: Call[] = [];
const stubs = new Map<string, Stub>();

function recorded (operation: string) {
  return async (input: unknown) => {
    calls.push({ input, operation, });
    const stub = stubs.get(operation);

    if (!stub) throw new Error(`No stub for ${operation}`);

    return stub(input);
  };
}

/** The CMS is the API's outbound boundary: the shop resolves the target's invoice there. */
mock.module(
  "../../shared/lib/cms.adapter", () => ({
    cms: { operations: { payments: { resolveInvoice: recorded("payments.resolveInvoice"), }, }, },
  })
);

/** The payment server is the boundary to the SDK and the gateway. */
mock.module(
  "./server.service", () => ({
    paymentServer: {
      handleCallback: recorded("paymentServer.handleCallback"),
      listMethods: recorded("paymentServer.listMethods"),
      start: recorded("paymentServer.start"),
    },
  })
);

const { rpcHandler, } = await import("../../routes/rpc");

const sessionCookie = `${SESSION_COOKIE}=${signSession({
  displayName: null,
  phone: "+989120000000",
  profileComplete: true,
  sessionVersion: 3,
  userId: 7,
})}`;

function listed (methods: { available?: boolean; methodId: string; type: string }[]) {
  return {
    invoice: { amount: { amount: 250_000, unit: "IRT", }, hasItems: false, id: "301", status: "open", },
    methods: methods.map(({ available = true, ...method }) => ({
      ...method,
      adjustment: { amount: { amount: 0, unit: "IRT", }, percent: 0, },
      available,
      eligibilityCheck: false,
      mode: "live",
      payable: { amount: 250_000, unit: "IRT", },
      requiresItems: false,
      title: method.type,
    })),
  };
}

beforeEach(() => {
  calls.length = 0;
  stubs.clear();
  captureLogs("api");
  stubs.set("payments.resolveInvoice", async () => ({ amount: 250_000, invoiceId: "301", }));
  stubs.set("paymentServer.listMethods", async () => listed([
    { methodId: "5", type: "mock", },
    { methodId: "9", type: "zibal", }
  ]));
  stubs.set("paymentServer.start", async () => ({
    attemptId: "41",
    kind: "redirect",
    redirect: { method: "GET", url: "https://gateway.zibal.ir/start/9900", },
  }));
});

async function createAttempt (body: unknown): Promise<Response> {
  const { response, } = await rpcHandler.handle(
    new Request(
      "http://localhost/rpc/payments/attempts", {
        body: JSON.stringify(body),
        headers: { "content-type": "application/json", cookie: sessionCookie, },
        method: "POST",
      }
    ), { context: { clientAddress: "127.0.0.1", }, prefix: "/rpc", }
  );

  assert.ok(response);

  return response;
}

test("an attempt request with only an orderId resolves the order invoice and starts the zibal method", async () => {
  const idempotencyKey = randomUUID();
  const response = await createAttempt({ idempotencyKey, orderId: 9, });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    amount: 250_000,
    attemptId: "41",
    redirectUrl: "https://gateway.zibal.ir/start/9900",
  });
  assert.deepEqual(calls, [
    {
      input: { customerId: 7, target: { orderId: 9, purpose: "full", targetType: "order", }, },
      operation: "payments.resolveInvoice",
    },
    { input: { invoiceId: "301", ownerId: "7", }, operation: "paymentServer.listMethods", },
    {
      input: {
        expectedPayable: { amount: 250_000, unit: "IRT", },
        idempotencyKey,
        invoiceId: "301",
        methodId: "9",
        ownerId: "7",
      },
      operation: "paymentServer.start",
    }
  ]);
});

test("a custom-order attempt request resolves the custom order invoice for its purpose", async () => {
  const response = await createAttempt({ customOrderId: 12, idempotencyKey: randomUUID(), purpose: "deposit", targetType: "custom-order", });

  assert.equal(response.status, 200);
  assert.deepEqual(calls[0], {
    input: { customerId: 7, target: { customOrderId: 12, purpose: "deposit", targetType: "custom-order", }, },
    operation: "payments.resolveInvoice",
  });
});

test("a custom-order attempt request without a purpose is refused before any CMS call", async () => {
  const response = await createAttempt({ customOrderId: 12, idempotencyKey: randomUUID(), targetType: "custom-order", });

  assert.equal(response.status, 400);
  assert.deepEqual(calls, []);
});

test("an invoice without a zibal method answers CONFLICT and starts nothing", async () => {
  stubs.set("paymentServer.listMethods", async () => listed([{ methodId: "5", type: "mock", }]));
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 409);
  assert.equal(calls.some(({ operation, }) => operation === "paymentServer.start"), false);
});

test("an unavailable zibal method is skipped for the next available one", async () => {
  stubs.set("paymentServer.listMethods", async () => listed([
    { available: false, methodId: "8", type: "zibal", },
    { methodId: "9", type: "zibal", }
  ]));
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 200);
  assert.equal((calls.find(({ operation, }) => operation === "paymentServer.start")?.input as { methodId: string }).methodId, "9");
});

test("only an unavailable zibal method answers CONFLICT and starts nothing", async () => {
  stubs.set("paymentServer.listMethods", async () => listed([{ available: false, methodId: "8", type: "zibal", }]));
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 409);
  assert.equal(calls.some(({ operation, }) => operation === "paymentServer.start"), false);
});

test("a changed price answers CONFLICT", async () => {
  stubs.set("paymentServer.start", async () => { throw new PaymentError("PRICE_CHANGED"); });
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 409);
});

test("an invoice another customer owns answers FORBIDDEN", async () => {
  stubs.set("paymentServer.listMethods", async () => { throw new PaymentError("NOT_OWNER"); });
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 403);
});

test("a target CMS refuses to pay answers CONFLICT without listing methods", async () => {
  stubs.set("payments.resolveInvoice", async () => {
    throw new CMSOperationError({
      code: "CONFLICT",
      data: { reason: "not-payable", },
      defined: true,
      message: "Not payable",
      status: 409,
    });
  });
  const response = await createAttempt({ idempotencyKey: randomUUID(), orderId: 9, });

  assert.equal(response.status, 409);
  assert.deepEqual(calls.map(({ operation, }) => operation), ["payments.resolveInvoice"]);
});
