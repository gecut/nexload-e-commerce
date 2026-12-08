import type { Access, CollectionConfig, Where } from "payload";

import { paymentAttemptEntity } from "@repo/schema/payments/payment-attempt";

import { isCustomer, isService, isStaff, nobody, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/** A customer reads an attempt of a payment of their own order or of their own custom order. */
const ownerOfPaymentTargetOrPrivileged: Access = ({ req }) => {
  if (isStaff(req.user) || isService(req.user)) return true;
  if (!req.user || !isCustomer(req.user)) return false;
  const customerId = req.user.id;

  const ownedTargets: Where[] = [
    { "payment.order.customer": { equals: customerId, }, },
    { "payment.customOrder.customer": { equals: customerId, }, }
  ];

  return { or: ownedTargets, };
};

export const PaymentAttempts: CollectionConfig = {
  slug: "payment-attempts",
  labels: { plural: "تلاش‌های پرداخت", singular: "تلاش پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerOfPaymentTargetOrPrivileged,
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: payloadFields(paymentAttemptEntity).all(),
  indexes: [{ fields: ["payment", "idempotencyKey"], unique: true }],
};
