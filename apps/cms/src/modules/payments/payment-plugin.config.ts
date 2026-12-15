import type { Config, Field, Plugin } from "payload";

import { zibalDescriptor } from "@repo/contracts/payment-descriptors";
import { createServiceLogger } from "@repo/observability";

import { cmsEnv, isAdmin } from "@/shared/lib";
import { mockDescriptor } from "@nexload-sdk/payment";
import { type PaymentEventHandlers, paymentPlugin } from "@nexload-sdk/payment/payload";

/** The SDK task that re-dispatches undispatched payment events; the host schedules it. */
const REDISPATCH_TASK_SLUG = "payment-redispatch-events";

export const PAYMENT_QUEUE = "commerce-payments";

/** Schedules the SDK's `payment-redispatch-events` task every minute on the `commerce-payments` queue. */
export function withPaymentTaskSchedule(config: Config): Config {
  const tasks = config.jobs?.tasks ?? [];

  if (!tasks.some((task) => task.slug === REDISPATCH_TASK_SLUG)) {
    throw new Error("PAYMENT_REDISPATCH_TASK_MISSING");
  }

  return {
    ...config,
    jobs: {
      ...config.jobs,
      tasks: tasks.map((task) => (
        task.slug === REDISPATCH_TASK_SLUG
          ? { ...task, schedule: [{ cron: "* * * * *", queue: PAYMENT_QUEUE, }], }
          : task
      )),
    },
  };
}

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
    cardToCard: { enabled: false, },
    isAdmin: (req) => isAdmin(req.user),
    logger: createServiceLogger("cms", "payment").child({ component: "payment", }),
    // The mock type stays in every environment: it is the `payment-methods.type` enum, and a schema that depends on
    // NODE_ENV would drop `mock` from a migration generated under production. A live mock method cannot take a
    // payment anyway: the API registers the mock adapter only outside production, so its start fails.
    methodTypes: [zibalDescriptor, mockDescriptor],
    ownerCollection: "customers",
    sealPublicKey: cmsEnv.sealPublicKey,
    serviceToken: cmsEnv.paymentServiceToken,
    ...(options.events ? { events: options.events, } : {}),
  });

  return async (config) => withPaymentTaskSchedule(withoutRefundAction(await plugin(config)));
}
