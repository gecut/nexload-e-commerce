import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, test } from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { mock } from "bun:test";

import { SESSION_COOKIE } from "../../shared/lib/session-cookie.util";
import { signSession } from "../../shared/lib/session.util";

type CmsCall = { input: unknown; operation: string };

const cmsCalls: CmsCall[] = [];

/** The CMS is the API's outbound boundary: an attempt that already has a gateway token needs no Zibal call. */
mock.module(
  "../../shared/lib/cms.adapter", () => ({
    cms: {
      operations: {
        payments: {
          attachGatewayToken: async (input: unknown) => {
            cmsCalls.push({ input, operation: "payments.attachGatewayToken", });
            throw new Error("attachGatewayToken is not expected");
          },
          createAttempt: async (input: unknown) => {
            cmsCalls.push({ input, operation: "payments.createAttempt", });

            return { amount: 250_000, attemptId: 41, gatewayToken: "track-41", };
          },
        },
      },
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

beforeEach(() => {
  cmsCalls.length = 0;
  captureLogs("api");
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

test("a legacy attempt request with only an orderId pays the order target", async () => {
  const idempotencyKey = randomUUID();
  const response = await createAttempt({ idempotencyKey, orderId: 9, });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    amount: 250_000,
    attemptId: 41,
    redirectUrl: "https://gateway.zibal.ir/start/track-41",
  });
  assert.deepEqual(cmsCalls, [{
    input: { customerId: 7, idempotencyKey, orderId: 9, provider: "zibal", targetType: "order", },
    operation: "payments.createAttempt",
  }]);
});

test("a custom-order attempt request names the custom order and the purpose", async () => {
  const idempotencyKey = randomUUID();
  const response = await createAttempt({ customOrderId: 12, idempotencyKey, purpose: "deposit", targetType: "custom-order", });

  assert.equal(response.status, 200);
  assert.deepEqual(cmsCalls, [{
    input: { customerId: 7, customOrderId: 12, idempotencyKey, provider: "zibal", purpose: "deposit", targetType: "custom-order", },
    operation: "payments.createAttempt",
  }]);
});

test("a custom-order attempt request without a purpose is refused before any CMS call", async () => {
  const response = await createAttempt({ customOrderId: 12, idempotencyKey: randomUUID(), targetType: "custom-order", });

  assert.equal(response.status, 400);
  assert.deepEqual(cmsCalls, []);
});
