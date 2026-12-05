import { OrdersPage } from "@/modules/orders";
import { loadOrders } from "@/modules/orders/server";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileOrdersPage() {
  await requireSession("/profile/orders");

  return <OrdersPage initial={await loadOrders(1)} />;
}
