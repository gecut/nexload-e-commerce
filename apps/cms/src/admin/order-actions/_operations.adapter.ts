import { cmsOperations } from "@repo/contracts/cms";

import { createOperationsClient } from "@nexload-sdk/payload-operations/client";

/** Calls the CMS order and refund operations from the admin panel with the staff session cookie of this origin. */
export function orderOperationsClient() {
  return createOperationsClient({
    basePath: "/commerce",
    baseURL: `${window.location.origin}/api`,
    operations: cmsOperations,
  });
}

type OrdersClient = ReturnType<typeof orderOperationsClient>["orders"];
type PaymentsClient = ReturnType<typeof orderOperationsClient>["payments"];

/** Takes an order one step forward; only a shipping brings a tracking code. */
export const moveOrder = (input: Parameters<OrdersClient["transition"]>[0]) => orderOperationsClient().orders.transition(input);

export const cancelOrder = (input: Parameters<OrdersClient["cancelByStaff"]>[0]) => orderOperationsClient().orders.cancelByStaff(input);

export const correctTrackingCode = (input: Parameters<OrdersClient["setTrackingCode"]>[0]) => orderOperationsClient().orders.setTrackingCode(input);

export const settleRefund = (input: Parameters<PaymentsClient["settleRefund"]>[0]) => orderOperationsClient().payments.settleRefund(input);

export const rejectRefund = (input: Parameters<PaymentsClient["rejectRefund"]>[0]) => orderOperationsClient().payments.rejectRefund(input);
