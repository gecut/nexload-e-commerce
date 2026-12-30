import type { PayloadRequest } from "payload";

import { randomUUID } from "node:crypto";

import { revalidator, stockChangeTags } from "@/modules/integration";
import { runAfterCommit } from "@nexload-sdk/payload-hooks";

type StockTags = { tags: Set<string>; transaction: PayloadRequest["transactionID"] };

/** The tags of the stock changes in the open transaction of a request. */
const openStockTags = new WeakMap<PayloadRequest, StockTags>();

/**
 * Collects the tags of one stock change; the storefront hears of all changes of the transaction in one message after the
 * commit. `runAfterCommit` keeps one callback per key, so a message per product would forget the model that sold out as
 * soon as another model of the same product follows it in the order.
 */
export function collectStockTags(req: PayloadRequest, change: Parameters<typeof stockChangeTags>[0]): void {
  // Same opt-out as the revalidation hooks: seeds and tests write without a storefront.
  if (req.context.skipRevalidate === true) return;
  let open = openStockTags.get(req);

  // A job uses one request for many orders, each in its own transaction.
  if (open === undefined || open.transaction !== req.transactionID) {
    const tags = new Set<string>();

    open = { tags, transaction: req.transactionID, };
    openStockTags.set(req, open);
    // A key of its own: another request may share the transaction.
    runAfterCommit(req, `stock-tags:${randomUUID()}`, () => revalidator.send({ tags: [...tags], }));
  }
  for (const tag of stockChangeTags(change)) open.tags.add(tag);
}
