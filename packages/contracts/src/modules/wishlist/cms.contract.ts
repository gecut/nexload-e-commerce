import { productEntity, customerEntity as userEntity } from "@repo/schema";
import { z } from "zod";

import { type CMSOperationsTree, operation } from "@nexload-sdk/payload-operations/contract";

import { commerceOperationErrors } from "../../shared/lib/index";
import { productCardSchema } from "../catalog/index";

export const wishlistCmsContract = {
  list: operation({
    errors: commerceOperationErrors,
    input: z.object({ customerId: userEntity.idSchema, }),
    output: z.array(productCardSchema),
  }),
  toggle: operation({
    errors: commerceOperationErrors,
    input: z.object({
      customerId: userEntity.idSchema,
      productId: productEntity.idSchema,
    }),
    output: z.object({ wished: z.boolean(), }),
  }),
} as const satisfies CMSOperationsTree;
