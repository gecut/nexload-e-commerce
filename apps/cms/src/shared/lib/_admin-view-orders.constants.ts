import type { AdminView } from "./admin-view.util";

import { listSearchFields } from "./list-search.util";

// The buyer is the column `customer`: the stored snapshot is a group, and Payload shows no group without its own cell.
export const orderViews: Record<string, AdminView> = {
  "custom-orders": {
    list: {
      columns: ["number", "status", "customer", "orderTotal", "createdAt", "totalQuantity"],
      search: listSearchFields["custom-orders"],
      tabs: ["deposit-paid", "design-review", "in-production", "ready-to-ship", "shipped"],
    },
  },
  orders: {
    list: {
      columns: ["number", "status", "customer", "finalAmount", "createdAt"],
      search: listSearchFields.orders,
      tabs: ["paid", "processing", "shipped", "delivered"],
    },
  },
};
