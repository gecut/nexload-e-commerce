import { cmsOperations } from "@repo/contracts/cms";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

type ErrorDefinitions = Record<string, { message: string; status: number }>;

/**
 * What the operation server adds to a call: the operation and its error factories. The seed calls the handlers of the
 * shop directly, so a refusal by the shop's own rules ends the run with the code of the operation.
 */
function callOf<Operation extends { errors: ErrorDefinitions }>(name: string, operation: Operation) {
  const errors = Object.fromEntries(
    Object.entries(operation.errors).map(([code, { message, status }]) => [
      code,
      (options?: { cause?: unknown; data?: unknown }) => new CMSOperationError({
        cause: options?.cause,
        code,
        data: options?.data,
        defined: true,
        message,
        status,
      }),
    ]),
  ) as {
    [Code in Extract<keyof Operation["errors"], string>]:
    (options?: { cause?: unknown; data?: unknown }) => CMSOperationError<Code, never, true>
  };

  return { errors, operation: { definition: operation, name, path: `/${name.replaceAll(".", "/")}`, }, };
}

export const calls = {
  addAdjustment: callOf("customOrders.addAdjustment", cmsOperations.customOrders.addAdjustment),
  approveReturn: callOf("returns.approve", cmsOperations.returns.approve),
  cancelByStaff: callOf("orders.cancelByStaff", cmsOperations.orders.cancelByStaff),
  cancelCustomOrder: callOf("customOrders.cancel", cmsOperations.customOrders.cancel),
  cancelOrder: callOf("orders.cancel", cmsOperations.orders.cancel),
  closeReturn: callOf("returns.close", cmsOperations.returns.close),
  createCustomOrder: callOf("customOrders.create", cmsOperations.customOrders.create),
  createReturn: callOf("returns.create", cmsOperations.returns.create),
  moderateReview: callOf("reviews.moderate", cmsOperations.reviews.moderate),
  moveCustomOrder: callOf("customOrders.transition", cmsOperations.customOrders.transition),
  moveOrder: callOf("orders.transition", cmsOperations.orders.transition),
  placeOrder: callOf("checkout.placeOrder", cmsOperations.checkout.placeOrder),
  previewOrder: callOf("checkout.preview", cmsOperations.checkout.preview),
  rejectReturn: callOf("returns.reject", cmsOperations.returns.reject),
  settleRefund: callOf("payments.settleRefund", cmsOperations.payments.settleRefund),
  submitContact: callOf("inquiries.submitContact", cmsOperations.inquiries.submitContact),
  submitReview: callOf("reviews.submit", cmsOperations.reviews.submit),
  submitSupplier: callOf("inquiries.submitSupplierApplication", cmsOperations.inquiries.submitSupplierApplication),
};
