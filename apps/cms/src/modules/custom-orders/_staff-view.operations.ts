import type { PayloadRequest } from "payload";

import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { customOrderEventEntity } from "@repo/schema/custom-orders/custom-order-event";
import { match, P } from "ts-pattern";

import { staffReceiver } from "@/modules/orders";
import { capturedAmount, customOrderBalance, customOrderPayments, relationId } from "@/shared/lib";

import type { CustomOrderFile } from "../../generated/payload-types";
import type { CustomOrderHandlers } from "./custom-order.types";

import { hasVerifyingCustomOrderAttempt } from "./_payment-state.service";
import { findStaffCustomOrder, requireStaff } from "./_staff-write.service";
import {
  customOrderShippingMethod,
  customOrderTrackingUrl,
  projectCustomOrderAdjustment,
  projectCustomOrderFile,
  projectCustomOrderPayment,
  toCustomOrderSummary,
} from "./custom-order.mapper";
import {
  acceptsFileReplacement,
  canAddAdjustment,
  type CustomOrderActor,
  type CustomOrderStatus,
  decideCustomOrderTransition,
  staffCustomOrderActions,
  trackingCodeWrite,
} from "./lifecycle.service";

type StaffView = Awaited<ReturnType<CustomOrderHandlers["getStaffView"]>>;
type StaffAction = StaffView["actions"][number];
type StaffActor = Extract<CustomOrderActor, { kind: "staff" }>;

/** The lifecycle moves and the other writes the staff member may make now; a running verification blocks a cancel. */
function staffActions(status: CustomOrderStatus, actor: StaffActor, verifying: boolean): StaffAction[] {
  const transitions = staffCustomOrderActions(status, actor.role).flatMap((to): StaffAction[] => match(to)
    .with("cancelled", (): StaffAction[] => (verifying ? [] : ["cancel"]))
    .with(
      P.union("design-review", "in-production", "awaiting-balance", "ready-to-ship", "shipped", "delivered"),
      (target): StaffAction[] => [target],
    )
    // The system alone moves a custom order to these; the staff targets never include them.
    .with(P.union("deposit-paid", "expired"), (): StaffAction[] => [])
    .exhaustive());

  return [
    ...transitions,
    ...(canAddAdjustment(status, actor) ? ["add-adjustment" as const] : []),
    ...(acceptsFileReplacement(status) ? ["replace-file" as const] : []),
    ...(trackingCodeWrite(status) ? ["set-tracking-code" as const] : []),
  ];
}

/**
 * The stored name and MIME type of an artwork file, so the panel previews only raster images. The upload
 * collection sets both on every row; a row without them is a data integrity error.
 */
function uploadMetadata(file: CustomOrderFile): { filename: string; mimeType: string } {
  if (!file.filename || !file.mimeType) {
    throw new Error(`Custom-order file ${String(file.id)} has no stored filename or MIME type.`);
  }

  return { filename: file.filename, mimeType: file.mimeType, };
}

/** The event history of a custom order, oldest first, read with the staff member's own access. */
async function staffEvents(req: PayloadRequest, customOrderId: number) {
  const events = await req.payload.find({
    collection: "custom-order-events",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    // The id breaks ties: the events of one transaction may share a timestamp.
    sort: ["createdAt", "id"],
    where: { customOrder: { equals: customOrderId, }, },
  });
  const fields = customOrderEventEntity.fields;

  // Every writer sets the type and the actor; a row without them fails the parse as a data integrity error.
  return events.docs.map((event) => ({
    actor: fields.actor.schema.parse(event.actor),
    actorName: event.actorName,
    createdAt: event.createdAt,
    fromStatus: fields.fromStatus.schema.parse(event.fromStatus ?? null),
    metadata: fields.metadata.schema.parse(event.metadata ?? {}),
    note: event.note ?? null,
    toStatus: fields.toStatus.schema.parse(event.toStatus ?? null),
    type: fields.type.schema.parse(event.type),
  }));
}

export const getStaffViewHandler: CustomOrderHandlers["getStaffView"] = async ({ errors, input, req, }) => {
  const staff = requireStaff(req, errors);
  const order = await findStaffCustomOrder(req, errors, input.customOrderId);
  const [adjustments, files, payments, events, verifying] = await Promise.all([
    req.payload.find({
      collection: "custom-order-adjustments",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      sort: ["createdAt", "id"],
      where: { customOrder: { equals: order.id, }, },
    }),
    req.payload.find({
      collection: "custom-order-files",
      depth: 0,
      // Files have no read access; the staff check above is the authorization.
      overrideAccess: true,
      pagination: false,
      req,
      sort: ["createdAt", "id"],
      where: { customOrder: { equals: order.id, }, },
    }),
    customOrderPayments(req, order.id),
    staffEvents(req, order.id),
    hasVerifyingCustomOrderAttempt(req, order.id),
  ]);
  const status = order.status ?? "awaiting-deposit";
  const depositPaid = capturedAmount(payments, "deposit");
  const shipped = decideCustomOrderTransition({
    actor: staff.actor,
    balance: 0,
    from: status,
    hasVerifyingAttempt: verifying,
    reason: null,
    shippingProvider: order.shippingMethodSnapshot.provider ?? null,
    to: "shipped",
    trackingCode: null,
  });

  return {
    actions: staffActions(status, staff.actor, verifying),
    adjustments: adjustments.docs.map((adjustment) => ({
      ...projectCustomOrderAdjustment(adjustment),
      actorName: adjustment.actorName,
    })),
    adjustmentTotal: order.adjustmentTotal,
    balanceAmount: customOrderBalance(order, depositPaid),
    balancePaid: capturedAmount(payments, "balance"),
    configurationSnapshot: configurationSnapshotSchema.parse(order.configurationSnapshot),
    customer: {
      fullName: `${order.customerSnapshot.firstName} ${order.customerSnapshot.lastName}`.trim(),
      id: relationId(order.customer),
      phone: order.customerSnapshot.phone,
    },
    depositPaid,
    events,
    files: files.docs.map((file) => ({
      ...projectCustomOrderFile(file),
      ...uploadMetadata(file),
      uploadedBy: { id: file.uploadedBy.actorId, name: file.uploadedBy.name, type: file.uploadedBy.type, },
    })),
    goodsTotal: order.goodsTotal,
    notes: order.notes ?? null,
    order: {
      ...toCustomOrderSummary(order),
      trackingCode: order.trackingCode ?? null,
      trackingUrl: customOrderTrackingUrl(order),
    },
    payments: payments.map(projectCustomOrderPayment),
    receiver: staffReceiver(order.shippingAddressSnapshot),
    shippingAmount: order.shippingAmount,
    shippingMethod: customOrderShippingMethod(order),
    trackingRequired: !shipped.allowed && shipped.reason === "tracking-required",
  };
};
