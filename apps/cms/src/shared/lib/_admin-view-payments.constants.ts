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
};
