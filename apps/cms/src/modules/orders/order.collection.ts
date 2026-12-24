import type { CollectionConfig } from "payload";

import { orderEntity } from "@repo/schema/orders/order";

import { nobody, ownerOrPrivileged, serverOnlyField, serviceOrAdmin, staffListSearch } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { writeNullTaxSnapshot } from "./tax-snapshot.util";

// Order lifecycle writers pass `overrideAccess: true`; every other caller cannot change these fields.
const lockedFieldNames: (keyof typeof orderEntity.fields)[] = [
  "status",
  "stockReleasedAt",
  "subtotal",
  "shippingAmount",
  "discountAmount",
  "finalAmount",
  "cancelledAt",
  "sourceCart",
  "taxAmount",
  "taxSnapshot",
  "trackingCode",
  "shippedAt",
  "deliveredAt"
];
const lockedFields: ReadonlySet<string> = new Set(lockedFieldNames);

const fields = payloadFields(orderEntity).all();

for (const field of fields) {
  if (!("name" in field)) continue;
  if (!lockedFields.has(field.name)) continue;
  const access = "access" in field ? field.access : undefined;

  Object.assign(field, { access: { ...access, update: serverOnlyField, }, });
}

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { plural: "سفارش‌ها", singular: "سفارش", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerOrPrivileged("customer"),
    update: serviceOrAdmin,
  },
  admin: {
    description:
      "سفارش را باز کنید تا کار بعدی را ببینید. برای جست‌وجو، شماره سفارش، نام یا موبایل خریدار یا کد رهگیری را بنویسید.",
    useAsTitle: "number",
  },
  fields: [
    {
      name: "orderActions",
      type: "ui",
      label: "کار بعدی",
      admin: { components: { Field: "@/admin/order-actions/panel.comp#OrderActionsPanel", }, },
    },
    ...fields
  ],
  hooks: {
    beforeOperation: [writeNullTaxSnapshot, staffListSearch("orders")],
  },
  indexes: [{ fields: ["customer", "idempotencyKey"], unique: true }],
};
