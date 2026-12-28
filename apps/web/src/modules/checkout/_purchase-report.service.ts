import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

import { ORPCError } from "@orpc/client";

import type { AnalyticsEvent } from "@/shared/lib/client";

type OrderDetail = InferContractRouterOutputs<ApiContract>["orders"]["detail"];

export type PurchaseOrder = Pick<OrderDetail, "finalAmount" | "paidAt"> & {
  items: Pick<OrderDetail["items"][number], "quantity">[]
};

export type PurchaseReportDeps = {
  /** Marks the order as counted; false when it already was, or when the mark cannot be kept. */
  count: (orderId: number) => boolean
  isCounted: (orderId: number) => boolean
  /** Waits; false when the customer left the page meanwhile. */
  pause: (delayMs: number) => Promise<boolean>
  readOrder: (orderId: number) => Promise<PurchaseOrder>
  track: (event: AnalyticsEvent) => void
};

/** A payment can still be on its way to the shop when the bank sends the customer back, so the order is read again. */
const readDelaysMs = [0, 5_000, 20_000, 60_000];

/** The order, or why there is none: `refused` by the API, or `unreachable`. The API client has logged the failure. */
async function readOrNot(read: () => Promise<PurchaseOrder>): Promise<"refused" | "unreachable" | PurchaseOrder> {
  try {
    return await read();
  } catch (error) {
    return error instanceof ORPCError ? "refused" : "unreachable";
  }
}

/**
 * Counts the purchase once in this browser, and only when the server says that the order is paid: the address of the
 * result page is input anyone can write.
 */
export async function reportPurchase(orderId: number, deps: PurchaseReportDeps): Promise<void> {
  for (const delay of readDelaysMs) {
    if (deps.isCounted(orderId) || !(await deps.pause(delay))) return;
    const order = await readOrNot(() => deps.readOrder(orderId));

    if (order === "refused") return;
    if (order === "unreachable" || order.paidAt === null) continue;
    if (deps.count(orderId)) {
      deps.track({
        amount: order.finalAmount,
        itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
        name: "purchase",
      });
    }

    return;
  }
}
