import type { CollectionConfig } from "payload";

import { cartEntity } from "@repo/schema/carts/cart";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerOrPrivileged, serviceOrAdmin } from "../../shared/lib/principal.access";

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
  fields: payloadFields(cartEntity).all(),
};
