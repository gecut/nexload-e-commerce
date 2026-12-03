import type { JobsConfig } from "payload";

import { notificationProjectorTask } from "./notification-projector.task";
import { orderExpiryTask } from "./order-expiry.task";
import { smsDeliveryTask } from "./sms-delivery.task";

export const jobs: JobsConfig = {
  autoRun: [
    { queue: "default", },
    { queue: "commerce-orders", },
    { queue: "commerce-notifications", },
    { queue: "commerce-notifications-sms", }
  ],
  tasks: [
    orderExpiryTask,
    notificationProjectorTask,
    smsDeliveryTask
  ],
};
