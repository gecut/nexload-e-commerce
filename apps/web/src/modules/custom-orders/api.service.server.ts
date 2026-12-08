import "server-only";

import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

import { ordersPageSize } from "@/shared/lib";
import { serverApi } from "@/shared/lib/server";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

/** The custom order id of a `/profile/custom-orders/[id]` segment, or `null` when it is not a positive safe integer. */
export function parseCustomOrderId(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);

  return Number.isSafeInteger(id) ? id : null;
}

export async function loadCustomOrders(
  page: number,
): Promise<ApiOutputs["customOrders"]["listMine"]> {
  return (await serverApi()).customOrders.listMine({ page, pageSize: ordersPageSize });
}

/** The custom order, or `null` when the API answers `NOT_FOUND`; every other error reaches the route error boundary. */
export async function loadCustomOrder(
  customOrderId: number,
): Promise<ApiOutputs["customOrders"]["getMine"] | null> {
  const api = await serverApi();

  try {
    return await api.customOrders.getMine({ customOrderId });
  } catch (error) {
    if (error instanceof ORPCError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}
