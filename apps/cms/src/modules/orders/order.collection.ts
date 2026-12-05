import type { CollectionConfig, FieldAccess } from "payload";

import { orderEntity } from "@repo/schema/orders/order";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { ownerOrPrivileged, serviceOrAdmin } from "../access";
import { readTaxSnapshotAsNull, writeNullTaxSnapshot } from "./order-tax-snapshot";

const immutableServerField: FieldAccess = () => false;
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

  Object.assign(field, { access: { ...access, update: immutableServerField, }, });
}

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { plural: "سفارش‌ها", singular: "سفارش", },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: ownerOrPrivileged("customer"),
    update: serviceOrAdmin,
  },
  admin: {
    defaultColumns: ["number", "customer", "status", "finalAmount", "createdAt"],
    group: "فروش و سفارش",
    listSearchableFields: ["number"],
    useAsTitle: "number",
  },
  fields: [
    {
      name: "orderActions",
      type: "ui",
      admin: { components: { Field: "@/components/payload/order-actions/order-actions-panel#OrderActionsPanel", }, },
    },
    ...fields
  ],
  hooks: {
    afterRead: [readTaxSnapshotAsNull],
    beforeOperation: [writeNullTaxSnapshot],
  },
  indexes: [{ fields: ["customer", "idempotencyKey"], unique: true }],
};
