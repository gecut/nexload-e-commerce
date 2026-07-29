import { outboxEventEntity } from "@repo/schema/integration/outbox-event";

import { serviceOrAdmin } from "../access";

import type { CollectionConfig } from "payload";

export const OutboxEvents: CollectionConfig = {
  slug: "outbox-events",
  labels: { plural: "رویدادهای خروجی", singular: "رویداد خروجی", },
  access: {
    create: serviceOrAdmin,
    delete: () => false,
    read: serviceOrAdmin,
    update: serviceOrAdmin,
  },
  admin: { hidden: true, },
  fields: outboxEventEntity.payload.all(),
};
