import type { CollectionBeforeDeleteHook } from "payload";

import { sql } from "@payloadcms/db-postgres";
import { APIError } from "payload";

import { formatStaffNumber, postgresTransaction } from "@/shared/lib";

/**
 * The database would empty the brand of every product without a word, so a brand with products stays, whatever the status
 * of the products is. The lock comes first: a product that gets the brand at the same moment is counted too.
 */
export const preventUsedBrandDelete: CollectionBeforeDeleteHook = async ({ id, req, }) => {
  await postgresTransaction(req).execute(sql`SELECT id FROM brands WHERE id = ${id} FOR UPDATE`);
  const { totalDocs } = await req.payload.count({
    collection: "products",
    // Deliberate overrideAccess exception: the rule holds for every row, whoever may read it.
    overrideAccess: true,
    req,
    where: { brand: { equals: id, }, },
  });

  if (totalDocs > 0) {
    throw new APIError(
      `این برند ${formatStaffNumber(totalDocs)} محصول دارد و حذف نمی‌شود. اول برند آن محصول‌ها را عوض یا خالی کنید.`,
      409,
    );
  }
};
