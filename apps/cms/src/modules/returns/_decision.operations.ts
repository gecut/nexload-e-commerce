import type { StaffReturnView } from "@repo/contracts/cms";

import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from "payload";
import { match, P } from "ts-pattern";

import { logRefundMilestone, recordTransferredRefund } from "@/modules/refunds";
import { isAdmin, type StaffActor, staffActor } from "@/shared/lib";

import type { OrderReturn } from "../../generated/payload-types";
import type { ReturnHandlers } from "./return.types";

import { lockReturn, logReturnMilestone, queueReturnEvent, returnProjection } from "./_request-write.service";
import { returnActions } from "./_staff-actions.util";

type StaffErrors = Parameters<ReturnHandlers["close"]>[0]["errors"];

type StaffWrite<T> = {
  action: StaffReturnView["actions"][number];
  errors: StaffErrors;
  req: PayloadRequest;
  returnId: number | string;
  write: (locked: { admin: StaffActor; orderId: number; row: OrderReturn }) => Promise<T>;
  /** Runs after the commit. It stands after `write`, whose result gives it its type. */
  log: (result: T, ids: { orderId: number; returnId: number }) => void;
};

/** Runs one step of an admin in its own transaction: the request is locked and must still offer the step. */
async function writeAsAdmin<T extends { row: OrderReturn }>({ action, errors, log, req, returnId, write }: StaffWrite<T>) {
  const admin = isAdmin(req.user) ? staffActor(req.user) : null;

  if (!admin) throw errors.FORBIDDEN();
  const started = await initTransaction(req);

  try {
    const { orderId, row } = await lockReturn(req, errors, returnId);

    if (!returnActions(row.status).includes(action)) throw errors.CONFLICT();
    const result = await write({ admin, orderId, row, });
    const projection = await returnProjection(req, result.row);

    if (started) await commitTransaction(req);
    log(result, { orderId, returnId: row.id, });

    return projection;
  } catch (error) {
    if (started) await killTransaction(req);
    throw error;
  }
}

function updateReturn(req: PayloadRequest, id: number, data: Partial<OrderReturn>): Promise<OrderReturn> {
  return req.payload.update({
    collection: "order-returns",
    data,
    depth: 0,
    id,
    // Deliberate overrideAccess exception: requests have no update access; `writeAsAdmin` checked the admin.
    overrideAccess: true,
    req,
  });
}

function decide(
  { errors, input, req }: Parameters<ReturnHandlers["approve"]>[0] | Parameters<ReturnHandlers["reject"]>[0],
  decision: { action: "approve"; status: "approved" } | { action: "reject"; status: "rejected" },
) {
  return writeAsAdmin({
    action: decision.action,
    errors,
    log: (_result, ids) => logReturnMilestone(decision.status, ids),
    req,
    returnId: input.returnId,
    async write({ admin, orderId, row }) {
      const decided = await updateReturn(req, row.id, {
        decidedAt: new Date().toISOString(),
        decidedBy: Number(admin.actorId),
        staffReply: input.staffReply,
        status: decision.status,
      });

      await queueReturnEvent(req, {
        payload: { orderId, returnId: row.id, status: decision.status, },
        type: "return.decided",
      });

      return { row: decided };
    },
  });
}

export const approveHandler: ReturnHandlers["approve"] = (args) => decide(args, { action: "approve", status: "approved", });

export const rejectHandler: ReturnHandlers["reject"] = (args) => decide(args, { action: "reject", status: "rejected", });

/**
 * Ends an approved request. It moves neither money nor stock: `refund` only records a transfer that an admin already
 * made. The customer reads the outcome on the order page and gets a message only about recorded money.
 */
export const closeHandler: ReturnHandlers["close"] = ({ errors, input, req, }) => writeAsAdmin({
  action: "close",
  errors,
  req,
  returnId: input.returnId,
  async write({ admin, orderId, row }) {
    const refund = input.refund
      ? match(await recordTransferredRefund(req, {
        actor: admin,
        amount: input.refund.amount,
        cause: "return",
        orderId,
        reasonText: `بازگرداندن کالا، درخواست شماره ${row.id}`,
        reference: input.refund.reference,
        transferredAt: input.refund.transferredAt,
      }))
        // The money or the number was used since the page was opened, or the amount was never possible.
        .with({ refused: P.string, }, () => {
          throw errors.CONFLICT();
        })
        .with({ refundId: P.number, }, (recorded) => recorded)
        .exhaustive()
      : null;

    return {
      refund,
      row: await updateReturn(req, row.id, {
        closedAt: new Date().toISOString(),
        closedBy: Number(admin.actorId),
        outcome: input.outcome,
        refund: refund?.refundId ?? null,
        status: "closed",
      }),
    };
  },
  log({ refund }, ids) {
    logReturnMilestone("closed", ids);
    if (refund) logRefundMilestone("settled", { ...refund, orderId: ids.orderId, });
  },
});
