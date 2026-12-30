import { requireSession } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { loadOrders } from "./api.service.server";
import { OrdersPage } from "./list.page.client";

export async function OrdersRoutePage() {
  const { id: memberId } = await requireSession("/profile/orders");

  return (
    <FreshVisit memberId={memberId}>
      <OrdersPage initial={await loadOrders(1)} />
    </FreshVisit>
  );
}
