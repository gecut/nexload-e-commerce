import type { AdminView } from "./admin-view.util";

import { listSearchFields } from "./list-search.util";

export const customerViews: Record<string, AdminView> = {
  customers: {
    list: {
      columns: ["fullName", "status", "phone", "createdAt"],
      search: listSearchFields.customers,
    },
  },
  inquiries: {
    list: {
      columns: ["fullName", "status", "kind", "phone", "createdAt"],
      search: listSearchFields.inquiries,
      tabs: ["new", "in-review", "resolved"],
    },
  },
};
