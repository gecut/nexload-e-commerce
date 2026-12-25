import type { CollectionConfig } from "payload";

import { wishlistItemEntity } from "@repo/schema/wishlist/wishlist-item";

import { ownerOrPrivileged } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const WishlistItems: CollectionConfig = {
  slug: "wishlist-items",
  labels: { plural: "علاقه‌مندی‌ها", singular: "علاقه‌مندی", },
  access: {
    create: ownerOrPrivileged("customer"),
    delete: ownerOrPrivileged("customer"),
    read: ownerOrPrivileged("customer"),
    update: () => false,
  },
  admin: { description: "محصولاتی که مشتری به علاقه‌مندی‌هایش اضافه کرده است.", hidden: true, },
  fields: payloadFields(wishlistItemEntity).all(),
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
