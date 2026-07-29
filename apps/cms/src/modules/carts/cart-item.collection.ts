import { cartItemEntity } from "@repo/schema/carts/cart-item";

import { ownerThroughOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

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
  fields: cartItemEntity.payload.all(),
  indexes: [{ fields: ["cart", "variant"], unique: true }],
};
