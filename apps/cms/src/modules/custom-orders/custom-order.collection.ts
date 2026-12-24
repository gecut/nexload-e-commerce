import type { CollectionBeforeOperationHook, CollectionConfig } from "payload";

import { customOrderEntity } from "@repo/schema/custom-orders/custom-order";

import { nobody, ownerOrPrivileged, serverOnlyField, serviceOrAdmin, staffListSearch } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const emptyStoredTaxSnapshot = { pricesIncludeTax: false, rateBasisPoints: null } as const;

const writeNullTaxSnapshot: CollectionBeforeOperationHook = ({ args }) => {
  const data: unknown = "data" in args ? args.data : undefined;

  if (typeof data === "object" && data !== null && "taxSnapshot" in data && data.taxSnapshot === null) {
    return { ...args, data: { ...data, taxSnapshot: emptyStoredTaxSnapshot } };
  }

  return args;
};

const lockedFieldNames: (keyof typeof customOrderEntity.fields)[] = [
  "status",
  "totalQuantity",
  "goodsTotal",
  "taxAmount",
  "taxAddedToTotal",
  "orderTotal",
  "depositRateBasisPoints",
  "depositAmount",
  "shippingAmount",
  "adjustmentTotal",
  "taxSnapshot",
  "configurationSnapshot",
  "trackingCode",
  "cancelledAt",
  "shippedAt",
  "deliveredAt",
];
const lockedFields: ReadonlySet<string> = new Set(lockedFieldNames);

const fields = payloadFields(customOrderEntity).all();

for (const field of fields) {
  if (!("name" in field)) continue;
  if (!lockedFields.has(field.name)) continue;
  const access = "access" in field ? field.access : undefined;

  Object.assign(field, { access: { ...access, update: serverOnlyField } });
}

export const CustomOrders: CollectionConfig = {
  slug: "custom-orders",
  labels: { plural: "سفارش اختصاصی", singular: "سفارش اختصاصی" },
  defaultSort: "-createdAt",
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerOrPrivileged("customer"),
    update: serviceOrAdmin,
  },
  admin: {
    description:
      "سفارش را باز کنید تا طرح، مبلغ‌ها و کار بعدی را ببینید. برای جست‌وجو، شماره سفارش، نام یا موبایل خریدار یا کد رهگیری را بنویسید.",
    useAsTitle: "number",
  },
  fields: [
    {
      name: "customOrderActions",
      type: "ui",
      label: "کار بعدی",
      admin: { components: { Field: "@/admin/custom-orders/panel.comp#CustomOrderActionsPanel" } },
    },
    ...fields,
  ],
  hooks: {
    beforeOperation: [writeNullTaxSnapshot, staffListSearch("custom-orders")],
  },
  indexes: [{ fields: ["customer", "idempotencyKey"], unique: true }],
};
