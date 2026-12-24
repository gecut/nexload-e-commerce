import type { Access, CollectionBeforeChangeHook, CollectionConfig, Where } from "payload";

import { paymentEntity } from "@repo/schema/payments/payment";
import { APIError } from "payload";

import { isCustomer, isService, isStaff, nobody, serviceOrAdmin } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { type PaymentTargetFields, paymentTargetOf } from "./target.util";

/** A customer reads a payment of their own order or of their own custom order. */
const ownerOfTargetOrPrivileged: Access = ({ req }) => {
  if (isStaff(req.user) || isService(req.user)) return true;
  if (!req.user || !isCustomer(req.user)) return false;
  const customerId = req.user.id;

  const ownedTargets: Where[] = [
    { "order.customer": { equals: customerId, }, },
    { "customOrder.customer": { equals: customerId, }, }
  ];

  return { or: ownedTargets, };
};

/** Every write keeps one valid target: the target type, its own relation only, and a purpose that type allows. */
const requireValidTarget: CollectionBeforeChangeHook = ({ data, originalDoc, }) => {
  const merged = { ...originalDoc, ...data, } as PaymentTargetFields;

  try {
    paymentTargetOf(merged);
  } catch {
    throw new APIError(
      "هدف پرداخت نامعتبر است: پرداخت سفارش فقط «کامل» و پرداخت سفارش اختصاصی فقط «بیعانه» یا «تسویه حساب» است و هر پرداخت فقط به یک هدف تعلق دارد.",
      400,
    );
  }

  return data;
};

export const Payments: CollectionConfig = {
  slug: "payments",
  labels: { plural: "پرداخت‌ها", singular: "پرداخت", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: ownerOfTargetOrPrivileged,
    update: serviceOrAdmin,
  },
  admin: { description: "هر پرداخت مشتری، با وضعیت و مبلغ بازگشت وجه آن.", hidden: true, },
  fields: payloadFields(paymentEntity).all(),
  hooks: {
    beforeChange: [requireValidTarget],
  },
  // The `baseline` migration makes both indexes partial (`WHERE <relation> IS NOT NULL`).
  indexes: [
    { fields: ["order", "purpose"], unique: true, },
    { fields: ["customOrder", "purpose"], unique: true, },
  ],
};
