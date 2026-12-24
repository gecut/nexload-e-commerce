import type { AdminView } from "./admin-view.util";

export const paymentViews: Record<string, AdminView> = {
  "order-refunds": {
    list: {
      columns: ["id", "status", "amount", "orderLink", "createdAt", "cause"],
      tabs: ["pending", "paid", "rejected"],
    },
  },
};
