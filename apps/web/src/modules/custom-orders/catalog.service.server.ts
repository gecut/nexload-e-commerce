import type { CustomOrderCatalog } from "@repo/contracts/custom-orders";

import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { cms, logWebError } from "@/shared/lib/server";

/**
 * The models, fabrics, methods, sizes, shipping methods and pricing settings the wizard offers, or
 * `null` when the CMS cannot answer (a build without the CMS included): the page then shows the
 * unavailable state instead of failing.
 */
export async function loadCustomOrderCatalog(): Promise<CustomOrderCatalog | null> {
  "use cache";

  cacheLife("catalog");
  cacheTag(CACHE_TAGS.customOrderCatalog);

  const startedAt = performance.now();

  try {
    return await cms.operations.customOrders.getCatalog({});
  } catch (error) {
    // The shortest profile wins, so a transient failure is not kept for the catalog lifetime.
    cacheLife("volatile");
    logWebError(
      {
        component: "custom-orders",
        durationMs: Math.round(performance.now() - startedAt),
        event: "custom-order.catalog.failed",
      },
      error,
      "Custom-order catalog unavailable; rendering the unavailable state",
    );

    return null;
  }
}
