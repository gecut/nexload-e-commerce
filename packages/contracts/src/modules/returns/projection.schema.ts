import {
  orderEntity,
  orderItemEntity,
  orderReturnBounds,
  orderReturnEntity,
  refundProjectionSchema,
  returnPhotoEntity,
  returnReasons
} from "@repo/schema";
import * as z from "zod";

import { canonicalPhoneSchema, isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";

const quantitySchema = z.number().int()
  .positive();

/** What the customer fills in. One request is one line of one order. */
export const returnRequestInputSchema = z.object({
  description: z.string().trim()
    .min(orderReturnBounds.description.minLength)
    .max(orderReturnBounds.description.maxLength),
  orderItemId: orderItemEntity.idSchema,
  quantity: quantitySchema,
  reason: z.enum(returnReasons),
});

/** The order line of a request, with the names the order recorded. */
const returnItemSchema = z.object({
  id: orderItemEntity.idSchema,
  title: z.string().min(1),
  variantTitle: z.string(),
});

/** One request as its customer and the staff read it. The texts are stored trimmed, so the output does not trim. */
export const orderReturnSchema = z.object({
  closedAt: isoTimestampSchema.nullable(),
  createdAt: isoTimestampSchema,
  decidedAt: isoTimestampSchema.nullable(),
  description: z.string().min(1),
  id: orderReturnEntity.idSchema,
  item: returnItemSchema,
  /** What happened in the end; null until the request is closed. */
  outcome: z.string().nullable(),
  photoIds: z.array(returnPhotoEntity.idSchema),
  quantity: quantitySchema,
  reason: orderReturnEntity.fields.reason.schema,
  /** The answer to the customer; null until the decision. */
  staffReply: z.string().nullable(),
  status: orderReturnEntity.fields.status.schema,
});

export type OrderReturn = z.infer<typeof orderReturnSchema>;

/** Everything the request form needs. */
export const returnOptionsSchema = z.object({
  acceptedReasons: z.array(z.enum(returnReasons)),
  conditionText: z.string(),
  /** The last moment for a request; null while the window has not started. */
  deadline: isoTimestampSchema.nullable(),
  items: z.array(returnItemSchema.extend({
    /**
     * Null when at least one unit is returnable. Otherwise the category of the product is excluded, or requests
     * already cover every unit.
     */
    refusal: z.enum(["excluded-category", "already-requested"]).nullable(),
    /**
     * The ordered quantity without the units in requests that are not rejected, and 0 for an excluded category. It does
     * not look at the window: `refusal` of the whole order does.
     */
    returnableQuantity: z.number().int()
      .nonnegative(),
  }).refine(
    (item) => (item.returnableQuantity === 0) === (item.refusal !== null),
    { error: "A line has a refusal exactly when no unit is returnable.", path: ["refusal"], }
  )),
  /**
   * Null when the customer can send a request now. Otherwise the shop takes no returns (switched off, or no reason is
   * accepted), the window has not started or has ended, or no line has a returnable unit left.
   */
  refusal: z.enum(["disabled", "not-started", "window-ended", "nothing-returnable"]).nullable(),
}).refine(
  (options) => options.refusal !== null || options.acceptedReasons.length > 0,
  { error: "A request needs at least one accepted reason.", path: ["acceptedReasons"], }
);

export type ReturnOptions = z.infer<typeof returnOptionsSchema>;

/** What a staff member may do with a request; empty for a person who may only read it. */
export const staffReturnActions = ["approve", "reject", "close"] as const;

/** The staff view of one request. */
export const staffReturnViewSchema = z.object({
  actions: z.array(z.enum(staffReturnActions)),
  closedByName: z.string().nullable(),
  customer: z.object({ mobile: canonicalPhoneSchema, name: z.string().min(1), }),
  decidedByName: z.string().nullable(),
  /** The line as it was sold, so an admin can work out the amount of a refund. */
  line: z.object({
    lineTotal: moneyAmountSchema,
    quantity: quantitySchema,
    sku: z.string().min(1),
    unitPrice: moneyAmountSchema,
  }),
  order: z.object({
    id: orderEntity.idSchema,
    number: z.string().min(1),
    status: orderEntity.fields.status.schema,
  }),
  /** The refund that was recorded when the request was closed, only for an admin. */
  refund: refundProjectionSchema.nullable(),
  /** The most that can still be refunded for the order; null for a person who may not record a refund. */
  refundableAmount: moneyAmountSchema.nullable(),
  request: orderReturnSchema,
});

export type StaffReturnView = z.infer<typeof staffReturnViewSchema>;
