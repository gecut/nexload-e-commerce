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

// The nine screens around an order, as the design places them (4.3 and Appendix A).
const outlines = {
  "custom-order-adjustments": ["customOrder", "amount", "reason", "actorName", { "اطلاعات فنی": ["actorId"] }],
  "custom-order-events": ["customOrder", "type", "fromStatus", "toStatus", "actor", "actorName", "note"],
  "custom-order-files": [
    "customOrder",
    "placementCode",
    "active",
    { uploadedBy: ["type", "name"] },
    "replacementReason",
    "replacedAt",
  ],
  "custom-orders": [
    "customOrderActions",
    { "لغو سفارش": ["cancellationReason", "cancelledAt"] },
    {
      "کالاها و مبلغ": [
        "totalQuantity",
        ["goodsTotal", "taxAddedToTotal"],
        ["orderTotal", "shippingAmount"],
        "adjustmentTotal",
        "notes",
      ],
    },
    receiver,
    { پرداخت: ["payments", ["depositAmount", "depositDeadline"]] },
    {
      "اطلاعات فنی": [
        "number",
        "idempotencyKey",
        "depositRateBasisPoints",
        "taxAmount",
        { taxSnapshot: ["rateBasisPoints", "pricesIncludeTax"] },
        "configurationSnapshot",
      ],
    },
  ],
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
    "customOrder",
    "invoice",
    "amount",
    "paidAmount",
    "refundedAmount",
    "status",
    "paidAt",
    ["refunds"],
  ],
};

// Payload adds the fields of a file after the plugins ran.
const addedByPayload = new Set(["file", "filename", "filesize", "focalX", "focalY", "height", "mimeType", "thumbnailURL", "url", "width"]);
const isAddedByPayload = (slug: string, field: Field) => (
  slug === "custom-order-files" && "name" in field && addedByPayload.has(field.name)
);

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    const fields = collections.find((candidate) => candidate.slug === slug)?.fields as Field[];

    assert.deepEqual(formOutline(fields.filter((field) => !isAddedByPayload(slug, field))), expected);
  });
}
