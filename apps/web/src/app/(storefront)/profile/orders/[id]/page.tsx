import { notFound } from "next/navigation";

import { OrderDetailPage } from "@/modules/orders";
import { loadOrder, parseOrderId } from "@/modules/orders/server";
import { requireSession } from "@/shared/lib/session.server";

export default async function ProfileOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = parseOrderId(id);

  if (orderId === null) notFound();
  await requireSession(`/profile/orders/${orderId}`);
  const order = await loadOrder(orderId);

  if (order === null) notFound();

  return <OrderDetailPage initial={order} />;
}
