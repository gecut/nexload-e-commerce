import { type PanelOperationsClient, panelOperationsClient } from "@/shared/lib/panel-operations.adapter";

type OrdersClient = PanelOperationsClient["orders"];
type PaymentsClient = PanelOperationsClient["payments"];

/** Takes an order one step forward; only a shipping brings a tracking code. */
export const moveOrder = (input: Parameters<OrdersClient["transition"]>[0]) => panelOperationsClient().orders.transition(input);

export const cancelOrder = (input: Parameters<OrdersClient["cancelByStaff"]>[0]) => panelOperationsClient().orders.cancelByStaff(input);

export const correctTrackingCode = (input: Parameters<OrdersClient["setTrackingCode"]>[0]) => panelOperationsClient().orders.setTrackingCode(input);

export const settleRefund = (input: Parameters<PaymentsClient["settleRefund"]>[0]) => panelOperationsClient().payments.settleRefund(input);

export const rejectRefund = (input: Parameters<PaymentsClient["rejectRefund"]>[0]) => panelOperationsClient().payments.rejectRefund(input);
