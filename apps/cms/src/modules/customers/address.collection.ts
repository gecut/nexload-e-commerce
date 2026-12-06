import type { CollectionConfig } from "payload";

import { addressEntity } from "@repo/schema/customers/address";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerOrPrivileged } from "../../shared/lib/principal.access";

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
  fields: payloadFields(addressEntity).all(),
  indexes: [{ fields: ["customer", "isDefault"] }],
};
