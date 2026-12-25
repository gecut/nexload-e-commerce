import type { FormEntry } from "./admin-form-view.util";
import type { AdminView } from "./admin-view.util";

import { accessViews } from "./_admin-view-access.constants";
import { catalogViews } from "./_admin-view-catalog.constants";
import { contentGlobalViews, contentViews } from "./_admin-view-content.constants";
import { customOrderOptionViews } from "./_admin-view-custom-order-options.constants";
import { customerViews } from "./_admin-view-customers.constants";
import { orderViews } from "./_admin-view-orders.constants";
import { paymentViews } from "./_admin-view-payments.constants";
import { reportViews } from "./_admin-view-reports.constants";
import { settingsGlobalViews, settingsViews } from "./_admin-view-settings.constants";

/** One entry per screen of the panel, by the slug of its collection. A list has its columns and search fields here only. */
export const adminViews: Record<string, AdminView> = {
  ...orderViews,
  ...customerViews,
  ...catalogViews,
  ...customOrderOptionViews,
  ...contentViews,
  ...paymentViews,
  ...settingsViews,
  ...accessViews,
  ...reportViews,
};

/** The same for the globals. A global has no list, so its entry is only the form. */
export const adminGlobalViews: Record<string, FormEntry[]> = {
  ...contentGlobalViews,
  ...settingsGlobalViews,
};
