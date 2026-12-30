"use client";

import { ordersPageSize } from "@/shared/lib";
import { browserApi, usePagedList } from "@/shared/lib/client";

import type { OrderPage } from "./_api.types";

/** The orders of the customer, page by page. Page 1 comes from the server. */
export function useOrderList(initial: OrderPage) {
  const { focusRefFor, message, needsSignIn, page, result, showPage } = usePagedList(
    initial,
    (nextPage) => browserApi.orders.list({ page: nextPage, pageSize: ordersPageSize }),
  );

  return {
    focusRefFor,
    message,
    /** The session ended: lead to the sign-in in place of the error. */
    needsSignIn,
    page,
    result,
    showPage,
  };
}
