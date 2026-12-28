import { notFound } from "next/navigation";

import { parseOrderId } from "@/shared/lib";
import { requireSession } from "@/shared/lib/server";

import { loadOrder, loadReturnOptions } from "./api.service.server";
import { OrderDetailPage } from "./detail.page.client";

export async function OrderDetailRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const orderId = parseOrderId(id);

  if (orderId === null) notFound();
  await requireSession(`/profile/orders/${orderId}`);
  const order = await loadOrder(orderId);

  if (order === null) notFound();

  return <OrderDetailPage initial={order} returnOptions={await loadReturnOptions(order)} />;
}
