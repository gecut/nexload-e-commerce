import type { CollectionConfig } from "payload";

import { paymentRefundEntity } from "@repo/schema/payments/payment-refund";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { adminOnly, isAdmin, nobody } from "../../shared/lib/principal.access";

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
  slug: "payment-refunds",
  labels: { plural: "بازپرداخت‌ها", singular: "بازپرداخت", },
  // Rows change only through the refund operations.
  access: {
    create: () => false,
    delete: nobody,
    read: adminOnly,
    update: () => false,
  },
  admin: {
    defaultColumns: ["payment", "amount", "status", "cause", "createdAt"],
    group: "فروش و سفارش",
  },
  fields,
};
