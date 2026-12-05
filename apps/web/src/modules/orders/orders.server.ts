import "server-only";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ordersPageSize } from "@/shared/config/page-sizes";
import { serverApi } from "@/shared/lib/api.server";

import { isNotFoundError } from "./_order-route";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export async function loadOrders(page: number): Promise<ApiOutputs["orders"]["list"]> {
  return (await serverApi()).orders.list({ page, pageSize: ordersPageSize });
}

/** The order, or `null` when the API answers `NOT_FOUND`; every other error reaches the route error boundary. */
export async function loadOrder(id: number): Promise<ApiOutputs["orders"]["detail"] | null> {
  const api = await serverApi();

  try {
    return await api.orders.detail({ orderId: id });
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}
