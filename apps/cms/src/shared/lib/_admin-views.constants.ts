import type { AdminView } from "./admin-view.util";

import { catalogViews } from "./_admin-view-catalog.constants";
import { contentViews } from "./_admin-view-content.constants";
import { customOrderOptionViews } from "./_admin-view-custom-order-options.constants";
import { customerViews } from "./_admin-view-customers.constants";
import { orderViews } from "./_admin-view-orders.constants";
import { paymentViews } from "./_admin-view-payments.constants";

/** One entry per screen of the panel, by the slug of its collection. A list has its columns and search fields here only. */
export const adminViews: Record<string, AdminView> = {
  ...orderViews,
  ...customerViews,
  ...catalogViews,
  ...customOrderOptionViews,
  ...contentViews,
  ...paymentViews,
};
