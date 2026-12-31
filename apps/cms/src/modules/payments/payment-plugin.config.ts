import type { Config, Field, Plugin } from "payload";

import { createServiceLogger } from "@repo/observability";

import { cmsEnv, isAdmin, logSettledOperation, PAYMENT_METHOD_TYPES } from "@/shared/lib";
import { type PaymentEventHandlers, paymentPlugin } from "@nexload-sdk/payment/payload";

export const PAYMENT_QUEUE = "commerce-payments";

function hideField(field: Field): Field {
  return { ...field, admin: { ...field.admin, condition: () => false, }, } as Field;
}

/**
 * Hides the SDK's provider refund action on invoices. Refunds are a shop feature (bank transfer through
 * `order-refunds`); Zibal cannot refund through the provider and answers `REFUND_NOT_SUPPORTED`, and a provider
 * refund would bypass the shop's ledger. The endpoint stays, admin-only, as the SDK mounts it.
 */
function withoutRefundAction(config: Config): Config {
  return {
    ...config,
    collections: (config.collections ?? []).map((collection) => (
      collection.slug === "payment-invoices"
        ? {
          ...collection,
          fields: collection.fields.map((field) => ("name" in field && field.name === "refundAction" ? hideField(field) : field)),
        }
        : collection
    )),
  };
}

/**
 * The SDK's payment collections, operations and tasks, wired with the shop's customers, admin rule and method
 * types. Invoices carry Toman (`IRT`); only the Zibal adapter in `apps/api` converts to Rial. Card-to-card stays off.
 * `events` takes the shop's payment event handlers.
 */
export function createShopPaymentPlugin(options: { events?: Partial<PaymentEventHandlers> } = {}): Plugin {
  const plugin = paymentPlugin({
    // `resolveInvoice` refuses it first; this closes the gap between that answer and the start of the attempt.
    blockWhileVerifying: true,
    cardToCard: { enabled: false, },
    isAdmin: (req) => isAdmin(req.user),
    logFailures: false,
    logger: createServiceLogger("cms", "payment").child({ component: "payment", }),
    // `PAYMENT_METHOD_TYPES` keeps the mock type in every environment; see its comment.
    methodTypes: PAYMENT_METHOD_TYPES,
    onSettled: logSettledOperation,
    ownerCollection: "customers",
    // Without it an event whose handler failed is never tried again. The other task is for card-to-card, which is off.
    schedules: { redispatchEvents: [{ cron: "* * * * *", queue: PAYMENT_QUEUE, }], },
    sealPublicKey: cmsEnv.sealPublicKey,
    serviceToken: cmsEnv.paymentServiceToken,
    ...(options.events ? { events: options.events, } : {}),
  });

  return async (config) => withoutRefundAction(await plugin(config));
}
