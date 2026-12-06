import type { CollectionConfig } from "payload";

import { cartItemEntity } from "@repo/schema/carts/cart-item";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../../shared/lib/principal.access";

export const CartItems: CollectionConfig = {
  slug: "cart-items",
  labels: { plural: "اقلام سبد", singular: "قلم سبد", },
  access: {
    create: serviceOrAdmin,
    delete: serviceOrAdmin,
    read: ownerThroughOrPrivileged("cart.customer"),
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: payloadFields(cartItemEntity).all(),
  indexes: [{ fields: ["cart", "variant"], unique: true }],
};
