import { type PanelOperationsClient, panelOperationsClient } from "@/shared/lib/panel-operations.adapter";

type ReturnsClient = PanelOperationsClient["returns"];

/** The whole request as staff see it, with what the person may do. */
export const readReturn = (input: Parameters<ReturnsClient["getStaffView"]>[0]) => panelOperationsClient().returns.getStaffView(input);

export const approveReturn = (input: Parameters<ReturnsClient["approve"]>[0]) => panelOperationsClient().returns.approve(input);

export const rejectReturn = (input: Parameters<ReturnsClient["reject"]>[0]) => panelOperationsClient().returns.reject(input);

/** Ends a request. A refund in it only records money that was already sent. */
export const closeReturn = (input: Parameters<ReturnsClient["close"]>[0]) => panelOperationsClient().returns.close(input);

/** One photo of the customer, as an address that only this tab can open. */
export async function readReturnPhoto(input: Parameters<ReturnsClient["downloadStaffPhoto"]>[0]): Promise<string> {
  const { contentBase64, mimeType } = await panelOperationsClient().returns.downloadStaffPhoto(input);
  const bytes = Uint8Array.from(atob(contentBase64), (character) => character.charCodeAt(0));

  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}
