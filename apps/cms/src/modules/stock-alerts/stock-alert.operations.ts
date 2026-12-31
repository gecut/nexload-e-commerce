import type { cmsOperations } from "@repo/contracts/cms";
import type { PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { lockCustomer, requireCustomer } from "@/modules/auth";
import { postgresTransaction, relationId } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import { stockAlertsOffered } from "./offer.service";

type StockAlertHandlers = CMSOperationHandlers<typeof cmsOperations>["stockAlerts"];

const MAX_WAITING_ALERTS = 30;

/** The variants the customer waits for, in the order in which they asked. */
async function waitingVariantIds(req: PayloadRequest, customerId: number): Promise<number[]> {
  const { docs } = await req.payload.find({
    collection: "stock-alerts",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    select: { variant: true },
    sort: ["requestedAt", "id"],
    where: { and: [{ customer: { equals: customerId } }, { status: { equals: "waiting" } }] },
  });

  return docs.map(({ variant }) => relationId(variant));
}

/** The stock of a variant that a customer can see in the shop; null for every other one. */
async function visibleStock(req: PayloadRequest, variantId: number): Promise<number | null> {
  // The contract also lets an id through as text, which need not be a number.
  if (!Number.isInteger(variantId)) return null;
  const { docs: [variant] } = await req.payload.find({
    collection: "product-variants",
    depth: 0,
    limit: 1,
    // The filters below are the rule for everybody, whoever calls.
    overrideAccess: true,
    req,
    select: { stockQuantity: true },
    where: {
      and: [
        { id: { equals: variantId } },
        { active: { equals: true } },
        { "product.status": { equals: "published" } },
      ],
    },
  });

  return variant ? variant.stockQuantity ?? 0 : null;
}

/** Sets the one row of the customer and the variant to waiting. A row that waits already keeps its place. */
async function saveWaitingAlert(req: PayloadRequest, customerId: number, variantId: number): Promise<void> {
  await postgresTransaction(req).execute(sql`
    INSERT INTO stock_alerts (customer_id, variant_id, status, requested_at)
    VALUES (${customerId}, ${variantId}, 'waiting', clock_timestamp())
    ON CONFLICT (customer_id, variant_id) DO UPDATE
    SET status = 'waiting',
        requested_at = clock_timestamp(),
        notified_at = NULL,
        next_attempt_at = NULL,
        updated_at = now()
    WHERE stock_alerts.status <> 'waiting'
  `);
}

/**
 * One statement that checks the status as it writes: it waits for a job that holds the row, and then leaves an alert
 * whose message was just queued as it is.
 */
async function cancelWaitingAlert(req: PayloadRequest, customerId: number, variantId: number): Promise<void> {
  await withTransaction(req, () => postgresTransaction(req).execute(sql`
    UPDATE stock_alerts
    SET status = 'cancelled', updated_at = now()
    WHERE customer_id = ${customerId} AND variant_id = ${variantId} AND status = 'waiting'
  `));
}

export const stockAlertHandlers: StockAlertHandlers = {
  async create({ errors, input, req }) {
    const customer = await requireCustomer(req, errors, input.customerId);
    const variantId = Number(input.variantId);

    if (!await stockAlertsOffered(req)) throw errors.CONFLICT({ data: { reason: "not-offered" } });
    const stock = await visibleStock(req, variantId);

    if (stock === null) throw errors.NOT_FOUND();
    if (stock > 0) throw errors.CONFLICT({ data: { reason: "in-stock" } });

    return withTransaction(req, async () => {
      // Requests of one customer run one after the other, so the limit holds for parallel ones too.
      await lockCustomer(req, customer.id);
      const waiting = await waitingVariantIds(req, customer.id);

      if (!waiting.includes(variantId)) {
        if (waiting.length >= MAX_WAITING_ALERTS) throw errors.CONFLICT({ data: { reason: "too-many" } });
        await saveWaitingAlert(req, customer.id, variantId);
      }

      return { variantIds: await waitingVariantIds(req, customer.id) };
    });
  },

  async list({ errors, input, req }) {
    const { id } = await requireCustomer(req, errors, input.customerId);

    return { variantIds: await waitingVariantIds(req, id) };
  },

  async remove({ errors, input, req }) {
    const { id } = await requireCustomer(req, errors, input.customerId);
    const variantId = Number(input.variantId);

    if (Number.isInteger(variantId)) await cancelWaitingAlert(req, id, variantId);

    return { variantIds: await waitingVariantIds(req, id) };
  },
};
