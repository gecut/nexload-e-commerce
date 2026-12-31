import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const outboxEventEntity = defineEntity({
  name: "OutboxEvent",
  fields: {
    type: field.text({ payload: { index: true, }, required: true, }),
    aggregate: field.text({ payload: { index: true, }, required: true, }),
    aggregateId: field.text({ nullable: true, payload: { index: true, }, }),
    payload: field.native({
      payload: { type: "json", },
      schema: z.record(
        z.string(), z.unknown()
      ),
    }),
    attempts: field.number({ defaultValue: 0, integer: true, minimum: 0, }),
    status: field.select({
      defaultValue: "pending",
      payload: { index: true, },
      values: [
        "pending",
        "processing",
        "delivered",
        "failed"
      ] as const,
    }),
    nextAttemptAt: field.date({
      payload: { index: true, },
      required: true,
    }),
    claimedAt: field.date({ nullable: true, }),
    claimedBy: field.text({ nullable: true, }),
    deliveredAt: field.date({ nullable: true, }),
    lastError: field.textarea({ maxLength: 2_000, nullable: true, }),
  },
});
