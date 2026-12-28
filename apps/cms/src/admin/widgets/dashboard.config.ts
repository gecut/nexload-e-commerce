import type { DashboardConfig } from "payload";

import { isAdmin } from "@/shared/lib";

/** Every widget of the start page. Each one checks the role itself: anybody may ask the server for a widget by slug. */
export type ShopWidgetSlug =
  | "awaited-variants"
  | "best-sellers"
  | "income"
  | "low-stock"
  | "oldest-orders"
  | "ongoing-work"
  | "system-health"
  | "waiting-work";

/** Payload's dashboard is experimental. This file is the only one that knows its shape. */
export const shopDashboard: DashboardConfig = {
  // Everybody on the staff sees the same cards first, an admin more below them. A row adds up to the full width.
  defaultLayout: ({ req }) => [
    { widgetSlug: "waiting-work", width: "large" },
    { widgetSlug: "ongoing-work", width: "small" },
    { widgetSlug: "oldest-orders", width: "medium" },
    { widgetSlug: "low-stock", width: "medium" },
    { widgetSlug: "awaited-variants", width: "full" },
    ...(isAdmin(req.user)
      ? [
          { widgetSlug: "income", width: "full" } as const,
          { widgetSlug: "best-sellers", width: "medium" } as const,
          { widgetSlug: "system-health", width: "medium" } as const,
        ]
      : []),
  ],
  widgets: [
    { slug: "waiting-work", Component: "@/admin/widgets/waiting-work.comp#WaitingWorkWidget" },
    { slug: "ongoing-work", Component: "@/admin/widgets/ongoing-work.comp#OngoingWorkWidget" },
    { slug: "oldest-orders", Component: "@/admin/widgets/oldest-orders.comp#OldestOrdersWidget" },
    { slug: "low-stock", Component: "@/admin/widgets/low-stock.comp#LowStockWidget" },
    { slug: "awaited-variants", Component: "@/admin/widgets/awaited-variants.comp#AwaitedVariantsWidget" },
    { slug: "income", Component: "@/admin/widgets/income.comp#IncomeWidget" },
    { slug: "best-sellers", Component: "@/admin/widgets/best-sellers.comp#BestSellersWidget" },
    { slug: "system-health", Component: "@/admin/widgets/system-health.comp#SystemHealthWidget" },
  ],
};
