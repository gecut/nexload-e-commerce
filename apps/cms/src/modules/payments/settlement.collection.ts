import type { CollectionConfig } from "payload";

import { paymentSettlementEntity } from "@repo/schema/payments/settlement";

import { adminOnly, hiddenUnlessAdmin, nobody } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const PAYMENT_SETTLEMENTS_SLUG = "payment-settlements";

/**
 * The settlement ledger: one row per SDK attempt whose captured money the shop booked into `payments`.
 * The unique `attempt` turns a replayed payment event into a no-op. Only the payment event handlers write it, on
 * their own transaction (`recordSettlement`, SQL `ON CONFLICT DO NOTHING`); nobody edits or deletes a booked settlement.
 */
export const PaymentSettlements: CollectionConfig = {
  slug: PAYMENT_SETTLEMENTS_SLUG,
  labels: { plural: "تسویه‌های پرداخت", singular: "تسویه پرداخت", },
  access: {
    create: nobody,
    delete: nobody,
    read: adminOnly,
    update: nobody,
  },
  admin: { hidden: hiddenUnlessAdmin, },
  fields: payloadFields(paymentSettlementEntity).all(),
};
