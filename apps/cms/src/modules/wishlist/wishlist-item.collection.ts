import { wishlistItemEntity } from "@repo/schema/wishlist/wishlist-item";

import { ownerOrPrivileged } from "../access";

import type { CollectionConfig } from "payload";

export const WishlistItems: CollectionConfig = {
  slug: "wishlist-items",
  labels: { plural: "اقلام علاقه‌مندی", singular: "قلم علاقه‌مندی", },
  access: {
    create: ownerOrPrivileged("customer"),
    delete: ownerOrPrivileged("customer"),
    read: ownerOrPrivileged("customer"),
    update: () => false,
  },
  admin: { hidden: true, },
  fields: wishlistItemEntity.payload.all(),
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
