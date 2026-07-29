import { orderExpiryTask } from "./order-expiry.task";
import { outboxDeliveryTask } from "./outbox-delivery.task";

import type { JobsConfig } from "payload";

export const jobs: JobsConfig = {
  autoRun: [
    { queue: "commerce-orders", },
    { queue: "commerce-outbox", }
  ],
  tasks: [orderExpiryTask, outboxDeliveryTask],
};
