import type { CollectionConfig } from "payload";

import { orderReturnEntity } from "@repo/schema/returns/order-return";

import { nobody, ownerOrPrivileged, staffListSearch } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/** A request is a record: only the operations of this module write it, with `overrideAccess: true`. */
export const OrderReturns: CollectionConfig = {
  slug: "order-returns",
  labels: { plural: "بازگرداندن کالا", singular: "درخواست بازگرداندن کالا", },
  defaultSort: "-createdAt",
  access: {
    create: nobody,
    delete: nobody,
    read: ownerOrPrivileged("customer"),
    update: nobody,
  },
  admin: {
    description:
      "درخواست را باز کنید تا کار بعدی را ببینید. برای جست‌وجو، شماره سفارش یا نام یا موبایل مشتری را بنویسید.",
    useAsTitle: "orderNumber",
  },
  fields: [
    {
      name: "returnActions",
      type: "ui",
      label: "کار بعدی",
      admin: { components: { Field: "@/admin/order-returns/panel.comp#OrderReturnPanel", }, },
    },
    // The name of a request in the panel. It is read through the order and has no column.
    {
      name: "orderNumber",
      type: "text",
      label: "شماره سفارش",
      virtual: "order.number",
      admin: { disableListColumn: true, disableListFilter: true, readOnly: true, },
    },
    ...payloadFields(orderReturnEntity).all()
  ],
  hooks: {
    beforeOperation: [staffListSearch("order-returns")],
  },
};
