import assert from "node:assert/strict";
import test from "node:test";

import { deliveryOutcome } from "./delivery-outcome.util";

test("a sent result marks the delivery sent with the provider message id", () => {
  assert.deepEqual(deliveryOutcome({ kind: "sent", messageId: "1", }), {
    next: "sent",
    providerReference: "1",
  });
});

test("a refused result fails the delivery with the provider code", () => {
  assert.deepEqual(deliveryOutcome({ code: 418, kind: "refused", }), {
    lastError: "SMS_PROVIDER_REFUSED_418",
    next: "failed",
    providerStatus: "418",
  });
});

test("an unreachable result retries the delivery", () => {
  assert.deepEqual(deliveryOutcome({ kind: "unreachable", }), {
    lastError: "SMS_PROVIDER_UNREACHABLE",
    next: "retry",
  });
});

test("an uncertain result marks the delivery uncertain", () => {
  assert.deepEqual(deliveryOutcome({ kind: "uncertain", }), {
    lastError: "SMS_DELIVERY_UNCERTAIN",
    next: "uncertain",
    providerStatus: null,
  });
});

test("a skipped send fails the delivery with the upper-cased reason", () => {
  assert.deepEqual(deliveryOutcome({ kind: "skipped", reason: "event-off", }), {
    lastError: "SMS_SKIPPED_EVENT_OFF",
    next: "failed",
    providerStatus: null,
  });
});
