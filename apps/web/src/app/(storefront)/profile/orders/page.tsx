import { OrdersPage } from "@/modules/orders";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileOrdersPage() {
  await requireSession("/profile/orders");

  return <OrdersPage />;
}
