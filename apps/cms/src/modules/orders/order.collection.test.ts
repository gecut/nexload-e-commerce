import assert from "node:assert/strict";
import test from "node:test";

import { Orders } from "./order.collection";

const lockedFields = [
  "status",
  "stockReleasedAt",
  "subtotal",
  "shippingAmount",
  "discountAmount",
  "finalAmount",
  "cancelledAt",
  "sourceCart",
  "taxAmount",
  "taxSnapshot",
  "trackingCode",
  "shippedAt",
  "deliveredAt"
];

interface FieldShape {
  access?: { update?: () => boolean };
  index?: boolean;
  unique?: boolean;
}

function field(name: string): FieldShape | undefined {
  const found = Orders.fields.find((candidate) => "name" in candidate && candidate.name === name);

  return found as FieldShape | undefined;
}

for (const name of lockedFields) {
  test(`order field ${name} cannot be updated through access`, () => {
    assert.equal(field(name)?.access?.update?.(), false);
  });
}

test("order cancellationReason stays updatable through access", () => {
  assert.equal(field("cancellationReason")?.access?.update, undefined);
});

test("order sourceCart is unique and indexed", () => {
  assert.equal(field("sourceCart")?.index, true);
  assert.equal(field("sourceCart")?.unique, true);
});
