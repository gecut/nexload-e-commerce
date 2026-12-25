import type { PayloadRequest } from "payload";

import type { ListFilter } from "@/admin/work-queues/list-url.util";

import { readCommercePolicy } from "@/modules/settings";
import { panelRead } from "@/shared/lib";

export type LowStock = {
  /** `title` is the one of the model. */
  rows: { id: number; product: string; stock: number; title: string }[];
  threshold: number;
};

/** Models on sale with little stock. The card reads with it and its link opens the list with it: both show the same. */
export const lowStockFilter = (threshold: number): ListFilter => ({
  active: { equals: true },
  "product.status": { equals: "published" },
  stockQuantity: { less_than_equal: threshold },
});

/** The models on sale with the lowest stock, up to the limit that the shop has set. */
export function readLowStock(pageRequest: PayloadRequest, limit = 5): Promise<LowStock> {
  return panelRead(pageRequest, async (req) => {
    const { inventory: { lowStockThreshold: threshold } } = await readCommercePolicy(req);
    const { docs } = await req.payload.find({
      collection: "product-variants",
      depth: 1,
      limit,
      overrideAccess: false,
      pagination: false,
      populate: { products: { title: true } },
      req,
      select: { product: true, stockQuantity: true, title: true },
      sort: ["stockQuantity", "id"],
      where: lowStockFilter(threshold),
    });

    return {
      rows: docs.map(({ id, product, stockQuantity, title }) => {
        if (typeof product === "number") throw new Error("VARIANT_PRODUCT_NOT_READ");

        return { id, product: product.title, stock: stockQuantity ?? 0, title };
      }),
      threshold,
    };
  });
}
