import type { SearchOutboxEvent } from "@repo/contracts/cms";

import { match } from "ts-pattern";

export type SearchSyncPlan = {
  rebuild: boolean;
  productIds: number[];
};

/**
 * Reduces a claimed batch to the work it needs. A rebuild rewrites every
 * published product, so it covers the product events of the same batch and
 * `productIds` is then empty. Otherwise the ids are unique and ascending.
 */
export function planSearchSync(events: SearchOutboxEvent[]): SearchSyncPlan {
  const targets = events.map((event) => match(event)
    .with({ type: "search.catalog.rebuild", }, () => "rebuild" as const)
    // Product ids are serial integers; the generic id schema also admits strings.
    .with({ type: "search.product.sync", }, ({ payload, }) => Number(payload.productId))
    .exhaustive());

  if (targets.includes("rebuild")) return { productIds: [], rebuild: true, };
  const ids = new Set(targets.filter((target): target is number => target !== "rebuild" && Number.isSafeInteger(target)));

  return { productIds: [...ids].sort((left, right) => left - right), rebuild: false, };
}
