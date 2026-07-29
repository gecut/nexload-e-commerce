import { addressEntity } from "@repo/schema/customers/address";

import { ownerOrPrivileged } from "../access";

import type { CollectionConfig } from "payload";

export const Addresses: CollectionConfig = {
  slug: "addresses",
  labels: { plural: "نشانی‌ها", singular: "نشانی", },
  access: {
    create: ownerOrPrivileged("customer"),
    delete: ownerOrPrivileged("customer"),
    read: ownerOrPrivileged("customer"),
    update: ownerOrPrivileged("customer"),
  },
  admin: { hidden: true, useAsTitle: "label", },
  fields: addressEntity.payload.all(),
  indexes: [{ fields: ["customer", "isDefault"] }],
};
