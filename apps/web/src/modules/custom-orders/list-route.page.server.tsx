import type { Metadata } from "next";

import { requireSession } from "@/shared/lib/server";

import { loadCustomOrders } from "./api.service.server";
import { CustomOrdersPage } from "./list.page.client";

export const customOrdersListRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "سفارش‌های اختصاصی",
};

export async function CustomOrdersRoutePage() {
  await requireSession("/profile/custom-orders");

  return <CustomOrdersPage initial={await loadCustomOrders(1)} />;
}
