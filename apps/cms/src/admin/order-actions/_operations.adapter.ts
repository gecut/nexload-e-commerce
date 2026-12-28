import { type PanelOperationsClient, panelOperationsClient } from "@/shared/lib/panel-operations.adapter";

type OrdersClient = PanelOperationsClient["orders"];
type PaymentsClient = PanelOperationsClient["payments"];

/** Takes an order one step forward; only a shipping brings a tracking code. */
export const moveOrder = (input: Parameters<OrdersClient["transition"]>[0]) => panelOperationsClient().orders.transition(input);

export const cancelOrder = (input: Parameters<OrdersClient["cancelByStaff"]>[0]) => panelOperationsClient().orders.cancelByStaff(input);

export const correctTrackingCode = (input: Parameters<OrdersClient["setTrackingCode"]>[0]) => panelOperationsClient().orders.setTrackingCode(input);

export const settleRefund = (input: Parameters<PaymentsClient["settleRefund"]>[0]) => panelOperationsClient().payments.settleRefund(input);

export const rejectRefund = (input: Parameters<PaymentsClient["rejectRefund"]>[0]) => panelOperationsClient().payments.rejectRefund(input);

/** What the invoice and the packing slip of an order say, read at once: the open page may be older than the order. */
export async function readOrderToPrint({ orderId }: Parameters<OrdersClient["getStaffReceipt"]>[0]) {
  const { orders } = panelOperationsClient();
  const [receipt, { order }] = await Promise.all([orders.getStaffReceipt({ orderId }), orders.getStaffView({ orderId })]);

  return { receipt, status: order.status };
}
