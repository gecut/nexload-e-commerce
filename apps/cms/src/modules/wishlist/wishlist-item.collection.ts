import type { CollectionConfig } from "payload";

import { wishlistItemEntity } from "@repo/schema/wishlist/wishlist-item";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerOrPrivileged } from "../../shared/lib/principal.access";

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
  fields: payloadFields(wishlistItemEntity).all(),
  indexes: [{ fields: ["customer", "product"], unique: true }],
};
