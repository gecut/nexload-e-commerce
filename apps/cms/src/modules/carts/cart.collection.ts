import { cartEntity } from "@repo/schema/carts/cart";

import { ownerOrPrivileged, serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const Carts: CollectionConfig = {
  slug: "carts",
  labels: { plural: "سبدهای خرید", singular: "سبد خرید", },
  access: {
    create: serviceOrAdmin,
    delete: serviceOrAdmin,
    read: ownerOrPrivileged("customer"),
    update: ownerOrPrivileged("customer"),
  },
  admin: { hidden: true, },
  fields: cartEntity.payload.all(),
};
