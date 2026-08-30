import { notificationProjectorTask } from "./notification-projector.task";
import { orderExpiryTask } from "./order-expiry.task";
import { outboxDeliveryTask } from "./outbox-delivery.task";
import { smsDeliveryTask } from "./sms-delivery.task";

import type { JobsConfig } from "payload";

export const jobs: JobsConfig = {
  autoRun: [
    { queue: "default", },
    { queue: "commerce-orders", },
    { queue: "commerce-outbox", },
    { queue: "commerce-notifications", },
    { queue: "commerce-notifications-sms", }
  ],
  tasks: [
    orderExpiryTask,
    outboxDeliveryTask,
    notificationProjectorTask,
    smsDeliveryTask
  ],
};
