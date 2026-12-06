import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const orderEventEntity = defineEntity({
  name: "OrderEvent",
  fields: {
    order: field.relationship({
      payload: { index: true, },
      relationTo: "orders",
      required: true,
    }),
    type: field.select({
      payload: { index: true, },
      values: [
        "placed",
        "payment-attempted",
        "payment-rejected",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "expired",
        "refunded"
      ] as const,
    }),
    actorType: field.select({
      values: [
        "customer",
        "staff",
        "service",
        "system"
      ] as const,
    }),
    actorId: field.text({ nullable: true, trim: true, }),
    actorName: field.text({ required: true, trim: true, }),
    metadata: field.native({
      payload: { type: "json", },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
  },
});
