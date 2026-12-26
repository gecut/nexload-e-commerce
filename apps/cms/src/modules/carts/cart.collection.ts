import type { CollectionConfig } from "payload";

import { cartEntity } from "@repo/schema/carts/cart";

import { ownerOrPrivileged, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const Carts: CollectionConfig = {
  slug: "carts",
  labels: { plural: "سبدهای خرید", singular: "سبد خرید", },
  access: {
    create: serviceOrAdmin,
    delete: serviceOrAdmin,
    read: ownerOrPrivileged("customer"),
    update: ownerOrPrivileged("customer"),
  },
  admin: { description: "سبد خرید مشتریان.", hidden: true, },
  fields: payloadFields(cartEntity).all(),
};
