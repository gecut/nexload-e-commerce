import type { CollectionBeforeDeleteHook } from "payload";

import { APIError } from "payload";

/**
 * A cart and an alert cannot exist without their model, so the database would refuse the delete with an error of its
 * own. A model in a cart stays, also in the cart of an order that was placed: a customer would lose the item without a
 * word. The alerts go with their model, in
 * the same transaction. An order keeps the names and prices of a model that is gone.
 */
export const clearVariantRelations: CollectionBeforeDeleteHook = async ({ id, req, }) => {
  const ofVariant = { variant: { equals: id, }, };
  const { totalDocs } = await req.payload.count({
    collection: "cart-items",
    // Deliberate overrideAccess exception: the rule holds for every row, whoever may read it.
    overrideAccess: true,
    req,
    where: ofVariant,
  });

  if (totalDocs > 0) {
    throw new APIError("این مدل به سبد خرید مشتری‌ها اضافه شده و حذف نمی‌شود. به‌جای حذف، «فعال» را خاموش کنید.", 409);
  }
  // Deliberate overrideAccess exception: nobody may delete an alert by hand.
  await req.payload.delete({ collection: "stock-alerts", overrideAccess: true, req, where: ofVariant, });
};
