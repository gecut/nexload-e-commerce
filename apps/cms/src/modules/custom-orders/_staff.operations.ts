import type { PayloadRequest } from "payload";

import { match, P } from "ts-pattern";

import { writeCmsEvent } from "@/shared/lib";

import type { CustomOrderHandlers } from "./custom-order.types";

import {
  findStaffCustomOrder,
  lockOrRefuse,
  requireStaff,
  type StaffErrors,
  writeCustomOrder,
  writeStaffEvent,
} from "./_staff-write.service";
import {
  canAddAdjustment,
  type CustomOrderRefusal,
  type CustomOrderTarget,
  trackingCodeEvent,
} from "./lifecycle.service";
import { applyCustomOrderTransition, logCustomOrderTransitioned } from "./transition.service";

type StaffHandlers = Pick<CustomOrderHandlers, "addAdjustment" | "cancel" | "setTrackingCode" | "transition">;

function refusalError(errors: StaffErrors, refusal: CustomOrderRefusal): Error {
  return match(refusal)
    .with("forbidden", () => errors.FORBIDDEN())
    .with("reason-required", () => errors.BAD_REQUEST())
    .with(P.union("invalid-transition", "payment-in-progress", "tracking-required"), () => errors.CONFLICT())
    .exhaustive();
}

/** The sum of every stored adjustment, read in the caller's transaction after the new one is written. */
async function adjustmentSum(req: PayloadRequest, customOrderId: number): Promise<number> {
  const adjustments = await req.payload.find({
    collection: "custom-order-adjustments",
    depth: 0,
    overrideAccess: true,
    pagination: false,
    req,
    where: { customOrder: { equals: customOrderId, }, },
  });

  return adjustments.docs.reduce((sum, adjustment) => sum + adjustment.amount, 0);
}

/** Applies one lifecycle transition for the staff user of the request; the lifecycle decides who may make it. */
async function runStaffTransition(
  req: PayloadRequest,
  errors: StaffErrors,
  input: { customOrderId: number | string; reason?: string; to: CustomOrderTarget; trackingCode?: string },
) {
  const staff = requireStaff(req, errors);
  const customOrder = await findStaffCustomOrder(req, errors, input.customOrderId);
  const request = {
    ...staff,
    customOrderId: customOrder.id,
    reason: input.reason,
    to: input.to,
    trackingCode: input.trackingCode,
  };

  return writeCustomOrder(req, {
    async apply() {
      const result = await applyCustomOrderTransition(req, request);

      if ("refused" in result) throw refusalError(errors, result.refused);

      return { customOrder: result.customOrder, log: () => logCustomOrderTransitioned(request, result), };
    },
  });
}

export const staffHandlers: StaffHandlers = {
  async addAdjustment({ errors, input, req, }) {
    const staff = requireStaff(req, errors);
    const customOrder = await findStaffCustomOrder(req, errors, input.customOrderId);

    return writeCustomOrder(req, {
      async apply() {
        const locked = await lockOrRefuse(req, errors, customOrder.id);

        // Adjustments are admin-only; an admin is refused only by the status.
        if (!canAddAdjustment(locked.status, staff.actor)) {
          throw staff.actor.role === "admin" ? errors.CONFLICT() : errors.FORBIDDEN();
        }
        const adjustment = await req.payload.create({
          collection: "custom-order-adjustments",
          data: {
            actorId: staff.actorId,
            actorName: staff.actorName,
            amount: input.amount,
            customOrder: locked.id,
            reason: input.reason,
          },
          overrideAccess: false,
          req,
          user: req.user,
        });
        const adjustmentTotal = await adjustmentSum(req, locked.id);
        const updated = await req.payload.update({
          collection: "custom-orders",
          data: { adjustmentTotal, },
          id: locked.id,
          // `adjustmentTotal` is locked for panel edits; it is always the sum of the stored adjustments.
          overrideAccess: true,
          req,
        });

        await writeStaffEvent(req, staff, {
          customOrder: locked.id,
          metadata: { adjustmentId: adjustment.id, adjustmentTotal, amount: input.amount, },
          note: input.reason,
          type: "adjustment-added",
        });

        return {
          customOrder: updated,
          log: () => writeCmsEvent(
            "success",
            { adjustmentId: adjustment.id, customOrderId: locked.id, event: "custom-order.adjustment.added", },
            "Custom-order adjustment added",
          ),
        };
      },
    });
  },

  async cancel({ errors, input, req, }) {
    return runStaffTransition(req, errors, { customOrderId: input.customOrderId, reason: input.reason, to: "cancelled", });
  },

  async setTrackingCode({ errors, input, req, }) {
    const staff = requireStaff(req, errors);
    const customOrder = await findStaffCustomOrder(req, errors, input.customOrderId);

    return writeCustomOrder(req, {
      async apply() {
        const locked = await lockOrRefuse(req, errors, customOrder.id);
        const type = trackingCodeEvent(locked.status);

        if (!type) throw errors.CONFLICT();
        // The lock returns no code; the read under the lock sees one that a colleague has just saved.
        const current = await findStaffCustomOrder(req, errors, locked.id);
        // The customer has seen the code of a shipped order. A courier may have left without one.
        const correction = type === "shipped" && Boolean(current.trackingCode);
        const updated = await req.payload.update({
          collection: "custom-orders",
          data: { trackingCode: input.trackingCode, },
          id: locked.id,
          // `trackingCode` is locked for panel edits; the staff check of the caller is the authorization.
          overrideAccess: true,
          req,
        });

        // The event carries the status the code was set in and writes no outbox row, so no second SMS is sent.
        await writeStaffEvent(req, staff, {
          customOrder: locked.id,
          metadata: { correction, trackingCode: input.trackingCode, },
          note: null,
          type,
        });

        return {
          customOrder: updated,
          // The code itself is not logged.
          log: () => writeCmsEvent(
            "success",
            { correction, customOrderId: locked.id, event: "custom-order.tracking-code.set", },
            "Custom-order tracking code set",
          ),
        };
      },
    });
  },

  async transition({ errors, input, req, }) {
    // A tracking code belongs only to the shipment; with any other target it would be silently dropped.
    if (input.trackingCode !== undefined && input.status !== "shipped") throw errors.BAD_REQUEST();

    return runStaffTransition(req, errors, {
      customOrderId: input.customOrderId,
      to: input.status,
      trackingCode: input.trackingCode,
    });
  },
};
