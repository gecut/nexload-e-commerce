import assert from "node:assert/strict";
import test from "node:test";

import { decidePrepare } from "./verification-policy.service";

const now = Date.parse("2026-12-04T10:00:00.000Z");
const attempt = {
  amount: 500_000,
  expiresAt: "2026-12-04T10:10:00.000Z",
  rejectionReason: null,
  status: "redirected",
  verifyingUntil: null,
} as const;
const order = { finalAmount: 500_000, status: "pending-payment" } as const;

test("a reloaded callback of a verified attempt reports the earlier success", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "verified" }, now, order: { ...order, status: "paid" }, otherAttemptStatuses: [] }),
    { kind: "already-recorded", outcome: "succeeded", rejectionReason: null },
  );
});

test("a reloaded callback of a failed attempt reports the earlier failure", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "failed" }, now, order, otherAttemptStatuses: [] }),
    { kind: "already-recorded", outcome: "failed", rejectionReason: null },
  );
});

test("a reloaded callback of a rejected attempt reports the stored reason", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, rejectionReason: "amount-mismatch", status: "rejected" },
      now,
      order,
      otherAttemptStatuses: [],
    }),
    { kind: "already-recorded", outcome: "rejected", rejectionReason: "amount-mismatch" },
  );
});

test("a rejected attempt without a stored reason reports no reason", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "rejected" }, now, order, otherAttemptStatuses: [] }),
    { kind: "already-recorded", outcome: "rejected", rejectionReason: null },
  );
});

test("a second callback during the lease waits", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, status: "verifying", verifyingUntil: "2026-12-04T10:01:00.000Z" },
      now,
      order,
      otherAttemptStatuses: [],
    }),
    { kind: "in-progress" },
  );
});

test("a stale lease is taken over", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, status: "verifying", verifyingUntil: "2026-12-04T09:59:00.000Z" },
      now,
      order,
      otherAttemptStatuses: [],
    }),
    { kind: "verify" },
  );
});

test("a lease ending exactly now is taken over", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, status: "verifying", verifyingUntil: "2026-12-04T10:00:00.000Z" },
      now,
      order,
      otherAttemptStatuses: [],
    }),
    { kind: "verify" },
  );
});

test("a verifying attempt without a lease is taken over", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "verifying" }, now, order, otherAttemptStatuses: [] }),
    { kind: "verify" },
  );
});

test("a cancelled attempt is refused as cancelled", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "cancelled" }, now, order, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "order-cancelled" },
  );
});

test("a cancelled attempt of an expired order is refused as expired", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, status: "cancelled" },
      now,
      order: { ...order, status: "expired" },
      otherAttemptStatuses: [],
    }),
    { kind: "reject", reason: "order-expired" },
  );
});

test("a cancelled attempt of a cancelled order is refused as cancelled", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, status: "cancelled" },
      now,
      order: { ...order, status: "cancelled" },
      otherAttemptStatuses: [],
    }),
    { kind: "reject", reason: "order-cancelled" },
  );
});

test("an expired attempt is refused as an expired session", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "expired" }, now, order, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "session-expired" },
  );
});

test("a created attempt is refused as an expired session", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, status: "created" }, now, order, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "session-expired" },
  );
});

test("an open attempt of a payable order is verified", () => {
  assert.deepEqual(decidePrepare({ attempt, now, order, otherAttemptStatuses: ["expired"] }), { kind: "verify" });
});

test("a payment for an expired order is refused before the gateway is called", () => {
  assert.deepEqual(
    decidePrepare({ attempt, now, order: { ...order, status: "expired" }, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "order-expired" },
  );
});

test("a payment for a cancelled order is refused", () => {
  assert.deepEqual(
    decidePrepare({ attempt, now, order: { ...order, status: "cancelled" }, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "order-cancelled" },
  );
});

for (const status of ["paid", "processing", "shipped", "delivered"] as const) {
  test(`a payment for a ${status} order is refused as already paid`, () => {
    assert.deepEqual(
      decidePrepare({ attempt, now, order: { ...order, status }, otherAttemptStatuses: [] }),
      { kind: "reject", reason: "order-already-paid" },
    );
  });
}

test("a payment is refused while another attempt is verifying", () => {
  assert.deepEqual(
    decidePrepare({ attempt, now, order, otherAttemptStatuses: ["verifying"] }),
    { kind: "reject", reason: "order-already-paid" },
  );
});

test("a payment is refused when another attempt is verified", () => {
  assert.deepEqual(
    decidePrepare({ attempt, now, order, otherAttemptStatuses: ["expired", "verified"] }),
    { kind: "reject", reason: "order-already-paid" },
  );
});

test("a payment of a different amount is refused", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, amount: 400_000 }, now, order, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "amount-mismatch" },
  );
});

test("an attempt exactly at its expiry is refused", () => {
  assert.deepEqual(
    decidePrepare({ attempt: { ...attempt, expiresAt: "2026-12-04T10:00:00.000Z" }, now, order, otherAttemptStatuses: [] }),
    { kind: "reject", reason: "session-expired" },
  );
});

test("an expired order outranks a mismatching amount", () => {
  assert.deepEqual(
    decidePrepare({
      attempt: { ...attempt, amount: 400_000 },
      now,
      order: { ...order, status: "expired" },
      otherAttemptStatuses: [],
    }),
    { kind: "reject", reason: "order-expired" },
  );
});
