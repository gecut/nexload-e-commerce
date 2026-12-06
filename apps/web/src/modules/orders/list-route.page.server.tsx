import { requireSession } from "@/shared/lib/server";

import { loadOrders } from "./api.service.server";
import { OrdersPage } from "./list.page.client";

export async function OrdersRoutePage() {
  await requireSession("/profile/orders");

  return <OrdersPage initial={await loadOrders(1)} />;
}
