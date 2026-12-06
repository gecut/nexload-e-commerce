import { oc } from "@orpc/contract";
import { productEntity } from "@repo/schema";
import { z } from "zod";

import { emptyInputSchema } from "../../shared/lib/index";
import { productCardSchema } from "../catalog/index";

export const wishlistApiContract = {
  list: oc.route({ method: "GET", path: "/wishlist", })
    .input(emptyInputSchema)
    .output(z.array(productCardSchema)),
  toggle: oc.route({ method: "PUT", path: "/wishlist/{productId}", })
    .input(z.object({ productId: productEntity.idSchema, }))
    .output(z.object({ wished: z.boolean(), })),
};
