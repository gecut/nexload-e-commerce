import type { AdminView } from "./admin-view.util";

export const paymentViews: Record<string, AdminView> = {
  "order-refunds": {
    form: [
      "orderLink",
      ["payment", "amount"],
      "cause",
      "reason",
      "destination",
      "providerReference",
      "rejectionNote",
      { sidebar: ["status", "transferredAt", "requestedBy"] },
    ],
    list: {
      columns: ["id", "status", "amount", "orderLink", "createdAt", "cause"],
      tabs: ["pending", "paid", "rejected"],
    },
  },
  "payment-attempts": {
    form: [
      { sidebar: ["status", "submittedAt", "reviewedBy", "reviewedAt"] },
      "reviewActions",
      "invoice",
      "method",
      "methodSnapshot",
      "baseAmount",
      "adjustmentAmount",
      "payableAmount",
      "destinationCard",
      "trackingCode",
      "payerCardLast4",
      "paidAtClaimed",
      "rejectReason",
      "failureCode",
      {
        technical: [
          "idempotencyKey",
          "idempotencyScope",
          "authority",
          "redirect",
          "providerRef",
          "expiresAt",
          "redirectedAt",
          "nextReconcileAt",
          "reconcileTries",
          "overdueNotifiedAt",
        ],
      },
    ],
    list: {
      columns: ["id", "status", "methodSnapshot.title", "payableAmount.amount", "createdAt"],
      search: ["trackingCode"],
      tabs: ["paid", "failed"],
    },
  },
  "payment-invoices": {
    form: [
      { sidebar: ["status", "paidAt", "expiresAt"] },
      "refundAction",
      "ref",
      "owner",
      "amount",
      "items",
      "paidAmount",
      "refundedAmount",
      "paidAttempt",
      "delivery",
    ],
    list: {
      columns: ["id", "status", "owner", "amount.amount", "createdAt"],
      tabs: ["open", "paid", "refunded"],
    },
  },
  "payment-methods": {
    // All at the top level: the component of the keys looks for its neighbours there.
    form: [
      { sidebar: ["isEnabled", "mode", "sortOrder"] },
      "title",
      "type",
      "logo",
      "adjustmentPercent",
      "minAmount",
      "maxAmount",
      "credentialsInput",
      "hasCredentials",
      "cards",
      "reviewDeadlineHours",
    ],
    list: { columns: ["title", "isEnabled", "type", "mode"] },
  },
  "payment-refunds": {
    form: [
      { sidebar: ["status", "kind", "recordedBy"] },
      "invoice",
      "attempt",
      "amount",
      "baseAmount",
      "reason",
      "items",
      { technical: ["providerData"] },
    ],
    list: { columns: ["id", "status", "amount.amount", "kind", "createdAt"] },
  },
  "payment-settlements": {
    form: ["attempt", "invoice", "payment", "kind", "amount"],
    list: { columns: ["id", "kind", "invoice", "amount", "createdAt"] },
  },
};
