import assert from "node:assert/strict";
import test from "node:test";

import { sendSmsDelivery } from "./sms-delivery";

test("SMS transport sends the documented idempotent request without leaking secrets", async () => {
  let requestBody: unknown;
  let requestAuthorization: string | null = null;
  const result = await sendSmsDelivery({
    authorization: "Bearer test-secret",
    idempotencyKey: "outbox:7:sms",
    phone: "+989121234567",
    template: "order-shipped",
    url: "https://sms.example.test/deliver",
    variables: { orderId: "12", },
  }, async (input, init) => {
    const request = new Request(input, init);
    requestAuthorization = request.headers.get("authorization");
    requestBody = await request.json();
    return new Response(null, {
      headers: { "x-provider-reference": "provider-123", },
      status: 202,
    });
  });

  assert.equal(requestAuthorization, "Bearer test-secret");
  assert.deepEqual(requestBody, {
    idempotencyKey: "outbox:7:sms",
    phone: "+989121234567",
    template: "order-shipped",
    variables: { orderId: "12", },
  });
  assert.deepEqual(result, { providerReference: "provider-123", });
});

test("SMS transport stores only a redacted HTTP failure", async () => {
  await assert.rejects(
    sendSmsDelivery({
      authorization: "Bearer test-secret",
      idempotencyKey: "outbox:7:sms",
      phone: "+989121234567",
      template: "order-shipped",
      url: "https://sms.example.test/deliver",
      variables: { orderId: "12", },
    }, async () => new Response("provider says token=secret for +989121234567", {
      status: 503,
    })),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, "SMS_DELIVERY_HTTP_503");
      assert.doesNotMatch(error.message, /secret|989121234567/u);
      return true;
    },
  );
});

test("SMS transport rejects non-HTTP endpoint protocols", async () => {
  await assert.rejects(
    sendSmsDelivery({
      authorization: "",
      idempotencyKey: "outbox:7:sms",
      phone: "+989121234567",
      template: "order-shipped",
      url: "file:///tmp/provider",
      variables: {},
    }),
    /SMS_DELIVERY_URL_INVALID/,
  );
});

test("SMS transport redacts timeout and network error details", async () => {
  await assert.rejects(
    sendSmsDelivery({
      authorization: "Bearer test-secret",
      idempotencyKey: "outbox:7:sms",
      phone: "+989121234567",
      template: "order-shipped",
      url: "https://sms.example.test/deliver",
      variables: {},
    }, async () => {
      throw new Error("timeout leaked Bearer test-secret +989121234567");
    }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, "SMS_DELIVERY_NETWORK_ERROR");
      assert.doesNotMatch(error.message, /secret|989121234567/u);
      return true;
    },
  );
});
