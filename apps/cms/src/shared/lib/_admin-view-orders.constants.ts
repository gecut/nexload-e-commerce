import type { AdminView } from "./admin-view.util";

import { type FormEntry, unlessSupport } from "./admin-form-view.util";
import { listSearchFields } from "./list-search.util";

const cancellation: FormEntry = {
  fields: ["cancellationReason", "cancelledAt"],
  section: "لغو سفارش",
  when: (data) => data.status === "cancelled",
};

const receiverAndShipping: FormEntry[] = [
  {
    fields: [
      ["recipientFirstName", "recipientLastName"],
      ["recipientPhone", "postalCode"],
      ["province", "city"],
      "addressLine",
      ["plaque", "unit"],
    ],
    group: "shippingAddressSnapshot",
  },
  {
    fields: [
      ["title", "price"],
      ["provider", "paymentMode"],
      "deliveryEstimate",
      { technical: ["code", "freeAbove", "trackingUrlTemplate"] },
    ],
    group: "shippingMethodSnapshot",
  },
  "trackingCode",
  ["shippedAt", "deliveredAt"],
  "customer",
  { fields: [["firstName", "lastName"], "phone"], group: "customerSnapshot" },
];

export const orderViews: Record<string, AdminView> = {
  "custom-order-adjustments": {
    form: ["customOrder", "amount", "reason", "actorName", { technical: ["actorId"] }],
    list: { columns: ["customOrder", "amount", "reason", "actorName", "createdAt"] },
  },
  "custom-order-events": {
    form: [
      "customOrder",
      "type",
      "fromStatus",
      "toStatus",
      "actor",
      "actorName",
      "note",
      { offForm: ["actorId", "metadata"] },
    ],
    list: { columns: ["type", "actorName", "createdAt"] },
  },
  "custom-order-files": {
    form: [
      "customOrder",
      "placementCode",
      "active",
      { fields: ["type", "name", { offForm: ["actorId"] }], group: "uploadedBy" },
      "replacementReason",
      "replacedAt",
    ],
    list: { columns: ["placementCode", "active", "replacedAt"] },
  },
  "custom-orders": {
    form: [
      "customOrderActions",
      cancellation,
      {
        tabs: [
          {
            fields: [
              "totalQuantity",
              ["goodsTotal", "taxAddedToTotal"],
              ["orderTotal", "shippingAmount"],
              "adjustmentTotal",
              "notes",
            ],
            label: "کالاها و مبلغ",
          },
          { fields: receiverAndShipping, label: "گیرنده و ارسال" },
          {
            fields: [
              { columns: ["purpose", "status", "amount", "paidAt"], join: "payments" },
              ["depositAmount", "depositDeadline"],
            ],
            label: "پرداخت",
          },
        ],
      },
      {
        technical: [
          "number",
          "idempotencyKey",
          "depositRateBasisPoints",
          "taxAmount",
          "taxSnapshot",
          "configurationSnapshot",
        ],
      },
      { offForm: ["status", "events", "adjustments", "files", "createdAt"] },
    ],
    list: {
      columns: ["number", "status", "customerSnapshot", "orderTotal", "createdAt", "totalQuantity"],
      search: listSearchFields["custom-orders"],
      tabs: ["deposit-paid", "design-review", "in-production", "ready-to-ship", "shipped"],
    },
  },
  "order-events": {
    form: ["order", "type", "actorType", "actorName", { offForm: ["actorId", "metadata"] }],
    list: { columns: ["type", "actorName", "createdAt"] },
  },
  "order-items": {
    form: [
      "order",
      "product",
      "variant",
      "quantity",
      "unitPrice",
      "lineTotal",
      {
        fields: [
          "source",
          "baseUnitPrice",
          "effectiveUnitPrice",
          "minimumQuantity",
          { offForm: ["discountBasisPoints"] },
        ],
        group: "pricingSnapshot",
      },
      {
        fields: ["sku", "title", "variantTitle", { offForm: ["productId", "variantId", "slug"] }],
        group: "productSnapshot",
      },
    ],
    list: { columns: ["product", "quantity", "unitPrice", "lineTotal"] },
  },
  "order-returns": {
    // The panel shows the whole request, because only its buttons change it.
    form: [
      "returnActions",
      ["order", "customer"],
      {
        offForm: [
          "orderNumber",
          "orderItem",
          "quantity",
          "reason",
          "description",
          "photos",
          "status",
          "staffReply",
          "decidedAt",
          "decidedBy",
          "outcome",
          "closedAt",
          "closedBy",
          "refund",
          "createdAt",
        ],
      },
    ],
    list: {
      columns: ["order", "status", "reason", "customer", "quantity", "createdAt"],
      search: listSearchFields["order-returns"],
      tabs: ["pending", "approved", "rejected", "closed"],
    },
  },
  orders: {
    form: [
      "orderActions",
      cancellation,
      {
        tabs: [
          {
            fields: [
              {
                columns: [
                  "productSnapshot.title",
                  "productSnapshot.variantTitle",
                  "quantity",
                  "unitPrice",
                  "lineTotal",
                ],
                join: "items",
              },
              ["subtotal", "discountAmount"],
              ["shippingAmount", "taxAmount"],
              "finalAmount",
            ],
            label: "کالاها و مبلغ",
          },
          { fields: receiverAndShipping, label: "گیرنده و ارسال" },
          {
            fields: [
              { columns: ["purpose", "status", "paidAmount", "refundedAmount", "paidAt"], join: "payment" },
              "paymentDeadline",
            ],
            label: "پرداخت",
          },
        ],
      },
      {
        technical: [
          "number",
          "idempotencyKey",
          "sourceCart",
          "stockReleasedAt",
          "taxSnapshot",
          "discountSnapshot",
        ],
      },
      { offForm: ["status", "events", "createdAt"] },
    ],
    list: {
      columns: ["number", "status", "customerSnapshot", "finalAmount", "createdAt"],
      search: listSearchFields.orders,
      tabs: ["paid", "processing", "shipped", "delivered"],
    },
  },
  payments: {
    form: [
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
      // Only an admin may read a refund. The first column has no cell of its own, because Payload hangs the button
      // that opens a row on it.
      {
        row: [{ columns: ["id", "status", "amount", "cause", "transferredAt"], join: "refunds" }],
        when: unlessSupport,
      },
    ],
    list: { columns: ["purpose", "status", "paidAmount", "paidAt"] },
  },
};
