import type { CollectionConfig } from "payload";

import { cartItemEntity } from "@repo/schema/carts/cart-item";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const CartItems: CollectionConfig = {
  slug: "cart-items",
  labels: { plural: "کالاهای سبد", singular: "کالای سبد", },
  access: {
    create: serviceOrAdmin,
    delete: serviceOrAdmin,
    read: ownerThroughOrPrivileged("cart.customer"),
    update: serviceOrAdmin,
  },
  admin: { description: "کالاهای داخل سبد خرید مشتری.", hidden: true, },
  fields: payloadFields(cartItemEntity).all(),
  indexes: [{ fields: ["cart", "variant"], unique: true }],
};
