import type { Metadata } from "next";

import { notFound, redirect } from "next/navigation";

import { parseOrderId } from "@/shared/lib";
import { requireSession } from "@/shared/lib/server";

import { ReceiptActions } from "./_receipt-actions.comp.client";
import { OrderReceiptSheet } from "./_receipt.comp";
import { loadOrder, loadReceipt } from "./api.service.server";

export const orderReceiptRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "فاکتور سفارش",
};

export async function OrderReceiptRoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = parseOrderId(id);

  if (orderId === null) notFound();
  const orderHref = `/profile/orders/${orderId}`;

  await requireSession(`${orderHref}/receipt`);
  const order = await loadOrder(orderId);

  if (order === null) notFound();
  // Nothing was paid, so there is no receipt; the order page says what is left to do.
  if (order.paidAt === null) redirect(orderHref);

  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-4 py-6 sm:px-8 sm:py-10 print:max-w-none print:px-px print:py-0">
      <ReceiptActions orderHref={orderHref} />
      <OrderReceiptSheet
        isCancelled={order.status === "cancelled"}
        receipt={await loadReceipt(orderId)}
      />
    </div>
  );
}
