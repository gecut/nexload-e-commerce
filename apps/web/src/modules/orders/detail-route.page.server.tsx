import { notFound } from "next/navigation";

import { requireSession } from "@/shared/lib/server";

import { loadOrder } from "./api.service.server";
import { OrderDetailPage } from "./detail.page.client";
import { parseOrderId } from "./route.util";

export async function OrderDetailRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = parseOrderId(id);

  if (orderId === null) notFound();
  await requireSession(`/profile/orders/${orderId}`);
  const order = await loadOrder(orderId);

  if (order === null) notFound();

  return <OrderDetailPage initial={order} />;
}
