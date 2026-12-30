"use client";

import { ordersPageSize } from "@/shared/lib";
import { browserApi, usePagedList } from "@/shared/lib/client";

import type { OrderPage } from "./_api.types";

/** The orders of the customer, page by page. Page 1 comes from the server. */
export function useOrderList(initial: OrderPage) {
  const { focusRefFor, message, page, result, showPage } = usePagedList(
    initial,
    (nextPage) => browserApi.orders.list({ page: nextPage, pageSize: ordersPageSize }),
  );

  return { focusRefFor, message, page, result, showPage };
}
