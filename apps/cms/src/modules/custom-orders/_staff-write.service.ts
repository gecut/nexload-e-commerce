import type { PayloadRequest, RequiredDataFromCollectionSlug } from "payload";

import { commitTransaction, initTransaction, killTransaction } from "payload";

import { lockCustomOrderForUpdate, type LockedCustomOrder } from "@/shared/lib";

import type { CustomOrder } from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";

import { toCustomOrderSummary } from "./custom-order.mapper";
import { customOrderStaff, type CustomOrderStaff } from "./transition.service";

/** The defined errors every staff operation declares (`commerceOperationErrors`). */
export type StaffErrors = Parameters<CustomOrderHandlers["transition"]>[0]["errors"];

/** What one staff write leaves: the written custom order and its milestone log, run after the commit. */
export type StaffWrite = { customOrder: CustomOrder; log: () => void };

/** The acting staff member of the request; FORBIDDEN for anyone else. */
export function requireStaff(req: PayloadRequest, errors: StaffErrors): CustomOrderStaff {
  const staff = customOrderStaff(req.user);

  if (!staff) throw errors.FORBIDDEN();

  return staff;
}

/** The access-checked read before a locked write that overrides access; NOT_FOUND when it is missing. */
export async function findStaffCustomOrder(
  req: PayloadRequest,
  errors: StaffErrors,
  customOrderId: number | string,
): Promise<CustomOrder> {
  const customOrder = await req.payload.findByID({
    collection: "custom-orders",
    depth: 0,
    disableErrors: true,
    id: customOrderId,
    overrideAccess: false,
    req,
  });

  if (!customOrder) throw errors.NOT_FOUND();

  return customOrder;
}

/** Locks the custom order in the caller's transaction; NOT_FOUND when it is gone. */
export async function lockOrRefuse(req: PayloadRequest, errors: StaffErrors, customOrderId: number): Promise<LockedCustomOrder> {
  const locked = await lockCustomOrderForUpdate(req, customOrderId);

  if (!locked) throw errors.NOT_FOUND();

  return locked;
}

/**
 * Runs one staff write in its own transaction and answers the summary of the written custom order. `apply` throws to
 * refuse; its `log` runs after the commit; `rollback` undoes what a rollback cannot, such as a written file.
 */
export async function writeCustomOrder(
  req: PayloadRequest,
  steps: { apply: () => Promise<StaffWrite>; rollback?: () => Promise<void> },
) {
  const started = await initTransaction(req);

  try {
    const result = await steps.apply();

    if (started) await commitTransaction(req);
    result.log();

    return toCustomOrderSummary(result.customOrder);
  } catch (error) {
    if (started) await killTransaction(req);
    if (steps.rollback) await steps.rollback();
    throw error;
  }
}

/** A staff event that changes no status, in the caller's transaction. */
export function writeStaffEvent(
  req: PayloadRequest,
  staff: CustomOrderStaff,
  event: Pick<RequiredDataFromCollectionSlug<"custom-order-events">, "customOrder" | "metadata" | "note" | "type">,
) {
  return req.payload.create({
    collection: "custom-order-events",
    data: {
      ...event,
      actor: "staff",
      actorId: staff.actorId,
      actorName: staff.actorName,
      fromStatus: null,
      toStatus: null,
    },
    // Deliberate overrideAccess exception: custom-order events have no create access; the caller checked the staff user.
    overrideAccess: true,
    req,
  });
}
