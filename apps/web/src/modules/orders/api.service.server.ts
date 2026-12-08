import "server-only";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { isNotFoundError, ordersPageSize } from "@/shared/lib";
import { serverApi } from "@/shared/lib/server";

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
