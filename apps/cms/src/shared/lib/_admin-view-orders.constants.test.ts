import type { Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { formOutline } from "../../../test/admin-form";
import configPromise from "../../payload.config";

const { collections } = await configPromise;

const address = {
  shippingAddressSnapshot: [
    ["recipientFirstName", "recipientLastName"],
    ["recipientPhone", "postalCode"],
    ["province", "city"],
    "addressLine",
    ["plaque", "unit"],
  ],
};
const receiver = {
  "گیرنده و ارسال": [
    address,
    {
      shippingMethodSnapshot: [
        ["title", "price"],
        ["provider", "paymentMode"],
        "deliveryEstimate",
        { "اطلاعات فنی": ["code", "freeAbove", "trackingUrlTemplate"] },
      ],
    },
    "trackingCode",
    ["shippedAt", "deliveredAt"],
    "customer",
    { customerSnapshot: [["firstName", "lastName"], "phone"] },
  ],
};

// The six screens around an order, as the design places them (4.3 and Appendix A).
const outlines = {
  "order-events": ["order", "type", "actorType", "actorName"],
  "order-items": [
    "order",
    "product",
    "variant",
    "quantity",
    "unitPrice",
    "lineTotal",
    { pricingSnapshot: ["source", "baseUnitPrice", "effectiveUnitPrice", "minimumQuantity"] },
    { productSnapshot: ["sku", "title", "variantTitle"] },
  ],
  "order-refunds": [
    { sidebar: ["status", "transferredAt", "requestedBy"] },
    "orderLink",
    ["payment", "amount"],
    "cause",
    "reason",
    { destination: ["sheba", "cardNumber", "holderName"] },
    "providerReference",
    "rejectionNote",
  ],
  "order-returns": ["returnActions", ["order", "customer"]],
  orders: [
    "orderActions",
    { "لغو سفارش": ["cancellationReason", "cancelledAt"] },
    {
      "کالاها و مبلغ": ["items", ["subtotal", "discountAmount"], ["shippingAmount", "taxAmount"], "finalAmount"],
    },
    receiver,
    { پرداخت: ["payment", "paymentDeadline"] },
    {
      "اطلاعات فنی": [
        "number",
        "idempotencyKey",
        "sourceCart",
        "stockReleasedAt",
        { taxSnapshot: ["rateBasisPoints", "pricesIncludeTax"] },
        "discountSnapshot",
      ],
    },
  ],
  payments: [
    "targetType",
    "purpose",
    "order",
    "invoice",
    "amount",
    "paidAmount",
    "refundedAmount",
    "status",
    "paidAt",
    ["refunds"],
  ],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    const fields = collections.find((candidate) => candidate.slug === slug)?.fields as Field[];

    assert.deepEqual(formOutline(fields), expected);
  });
}
