import "server-only";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { isNotFoundError, ordersPageSize } from "@/shared/lib";
import { serverApi } from "@/shared/lib/server";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export async function loadCustomOrders(
  page: number,
): Promise<ApiOutputs["customOrders"]["listMine"]> {
  return (await serverApi()).customOrders.listMine({ page, pageSize: ordersPageSize });
}

/** The custom order, or `null` when the API answers `NOT_FOUND`; every other error reaches the caller (the detail route lets it reach the error boundary). */
export async function loadCustomOrder(
  customOrderId: number,
): Promise<ApiOutputs["customOrders"]["getMine"] | null> {
  const api = await serverApi();

  try {
    return await api.customOrders.getMine({ customOrderId });
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}
