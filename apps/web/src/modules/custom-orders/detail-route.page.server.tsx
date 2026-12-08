import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { parseOrderId } from "@/shared/lib";
import { clientEnv, requireSession } from "@/shared/lib/server";

import { loadCustomOrder } from "./api.service.server";
import { CustomOrderDetailPage } from "./detail.page";

export const customOrderDetailRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "جزئیات سفارش اختصاصی",
};

export async function CustomOrderDetailRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customOrderId = parseOrderId(id);

  if (customOrderId === null) notFound();
  await requireSession(`/profile/custom-orders/${customOrderId}`);
  const order = await loadCustomOrder(customOrderId);

  if (order === null) notFound();

  return <CustomOrderDetailPage downloadBaseUrl={clientEnv.apiUrl} initial={order} />;
}
