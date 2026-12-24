import type { CollectionConfig } from "payload";

import { paymentRefundEntity } from "@repo/schema/payments/payment-refund";

import { adminOnly, isAdmin, nobody } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

const fields = payloadFields(paymentRefundEntity).all();

// The destination holds a Sheba or card number: only an admin reads or edits it.
for (const field of fields) {
  if ("name" in field && field.name === "destination" && field.type === "group") {
    field.access = {
      ...field.access,
      read: ({ req, }) => isAdmin(req.user),
      update: ({ req, }) => isAdmin(req.user),
    };
  }
}

export const PaymentRefunds: CollectionConfig = {
  slug: "order-refunds",
  labels: { plural: "بازگشت وجه", singular: "بازگشت وجه", },
  // Rows change only through the refund operations.
  access: {
    create: () => false,
    delete: nobody,
    read: adminOnly,
    update: () => false,
  },
  admin: {
    description:
      "پول‌هایی که باید به مشتری برگردد. بعد از واریز، شماره پیگیری را داخل همان سفارش ثبت کنید.",
  },
  fields: [
    {
      name: "orderLink",
      type: "ui",
      label: "باز کردن سفارش",
      admin: {
        components: {
          Cell: "@/admin/lists/refund-order-link.comp#RefundOrderLinkCell",
          Field: "@/admin/lists/refund-order-link.comp#RefundOrderLinkField",
        },
      },
    },
    ...fields
  ],
};
