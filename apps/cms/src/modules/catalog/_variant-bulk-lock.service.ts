import type { CollectionBeforeOperationHook, Where } from "payload";

import { sql } from "@payloadcms/db-postgres";

import { isStaff, postgresTransaction } from "@/shared/lib";

/**
 * Payload changes the chosen models of a list in one transaction, in the order of the list. Orders and the sale job take
 * models in id order, so this hook locks the chosen ones in that order first; otherwise each side could wait for the other.
 * A change of one model names an `id` and no `where`.
 */
export const lockBulkVariants: CollectionBeforeOperationHook = async ({
  args,
  operation,
  overrideAccess,
  req,
}) => {
  if (operation !== "update" && operation !== "delete") return args;
  const where: undefined | Where = "where" in args ? args.where : undefined;

  if (!where) return args;
  // Payload refuses everyone else after this hook, and nobody may hold rows until then.
  if (overrideAccess !== true && !isStaff(req.user)) return args;
  const { docs } = await req.payload.find({
    collection: "product-variants",
    depth: 0,
    overrideAccess: overrideAccess === true,
    pagination: false,
    req,
    select: { sku: true, },
    where,
  });

  if (docs.length > 0) {
    await postgresTransaction(req).execute(sql`
      SELECT id FROM product_variants
      WHERE id IN (${sql.join(docs.map(({ id }) => sql`${id}`), sql`, `)})
      ORDER BY id
      FOR NO KEY UPDATE
    `);
  }

  return args;
};
