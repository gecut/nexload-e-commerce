import "server-only";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { unstable_rethrow } from "next/navigation";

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

/**
 * What the customer may send back, or `null` for an order that has not left the shop. A failure must not take the order
 * page down: the server API adapter has logged it, and the form reads the options again when the customer opens it.
 */
export async function loadReturnOptions(
  order: Pick<ApiOutputs["orders"]["detail"], "id" | "status">,
): Promise<ApiOutputs["returns"]["options"] | null> {
  if (order.status !== "shipped" && order.status !== "delivered") return null;

  try {
    return await (await serverApi()).returns.options({ orderId: order.id });
  } catch (error) {
    unstable_rethrow(error);

    return null;
  }
}

/** The receipt of a paid order. The page has read the order first, so any refusal here is an error of the route. */
export async function loadReceipt(orderId: ApiOutputs["orders"]["detail"]["id"]): Promise<ApiOutputs["orders"]["receipt"]> {
  return (await serverApi()).orders.receipt({ orderId });
}
