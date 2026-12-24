import type { DashboardConfig } from "payload";

/** Every widget of the start page. Each one checks the role itself: anybody may ask the server for a widget by slug. */
export type ShopWidgetSlug =
  | "best-sellers"
  | "income"
  | "low-stock"
  | "oldest-orders"
  | "ongoing-work"
  | "system-health"
  | "waiting-work";

/** Payload's dashboard is experimental. This file is the only one that knows its shape. */
export const shopDashboard: DashboardConfig = {
  // Everybody on the staff sees the same cards first. A row adds up to the full width.
  defaultLayout: () => [
    { widgetSlug: "waiting-work", width: "large" },
    { widgetSlug: "ongoing-work", width: "small" },
    { widgetSlug: "oldest-orders", width: "medium" },
    { widgetSlug: "low-stock", width: "medium" },
  ],
  widgets: [
    { slug: "waiting-work", Component: "@/admin/widgets/waiting-work.comp#WaitingWorkWidget" },
    { slug: "ongoing-work", Component: "@/admin/widgets/ongoing-work.comp#OngoingWorkWidget" },
    { slug: "oldest-orders", Component: "@/admin/widgets/oldest-orders.comp#OldestOrdersWidget" },
    { slug: "low-stock", Component: "@/admin/widgets/low-stock.comp#LowStockWidget" },
  ],
};
