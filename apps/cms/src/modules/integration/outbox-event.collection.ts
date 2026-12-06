import type { CollectionConfig } from "payload";

import { outboxEventSchema } from "@repo/contracts/cms";
import { outboxEventEntity } from "@repo/schema/integration/outbox-event";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, serviceOrAdmin } from "../../shared/lib/principal.access";

type OutboxEventInput = {
  payload?: unknown
  type?: unknown
};

export function assertOutboxEventContract(
  data: OutboxEventInput | undefined,
  originalDoc?: OutboxEventInput,
  operation: "create" | "update" = originalDoc ? "update" : "create",
): void {
  const changesContract = Boolean(
    data && ("payload" in data || "type" in data)
  );

  if (operation === "update" && !changesContract) return;
  const parsed = outboxEventSchema.safeParse({
    payload: data && "payload" in data ? data.payload : originalDoc?.payload,
    type: data && "type" in data ? data.type : originalDoc?.type,
  });

  if (!parsed.success) throw new Error("OUTBOX_EVENT_INVALID");
}

export const OutboxEvents: CollectionConfig = {
  slug: "outbox-events",
  labels: { plural: "رویدادهای خروجی", singular: "رویداد خروجی", },
  access: {
    create: serviceOrAdmin,
    delete: nobody,
    read: serviceOrAdmin,
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: payloadFields(outboxEventEntity).all(),
  hooks: {
    beforeValidate: [({ data, operation, originalDoc, }) => {
      assertOutboxEventContract(data, originalDoc, operation);

      return data;
    }],
  },
};
