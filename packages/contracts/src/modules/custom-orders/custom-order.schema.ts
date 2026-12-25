import { addressEntity, customerEntity, paymentEntity, paymentPurposes, shippingMethodEntity } from "@repo/schema";
import { shippingPaymentModes, shippingProviders } from "@repo/schema/checkout/shipping-method";
import { configurationSnapshotSchema } from "@repo/schema/custom-orders/configuration-snapshot";
import { customOrderBounds, customOrderEntity } from "@repo/schema/custom-orders/custom-order";
import { customOrderAdjustmentEntity } from "@repo/schema/custom-orders/custom-order-adjustment";
import { customOrderEventEntity } from "@repo/schema/custom-orders/custom-order-event";
import { customOrderFileEntity } from "@repo/schema/custom-orders/custom-order-file";
import { decorationMethodEntity } from "@repo/schema/custom-orders/decoration-method";
import { fabricEntity } from "@repo/schema/custom-orders/fabric";
import { hatModelEntity } from "@repo/schema/custom-orders/hat-model";
import { hatSizeEntity } from "@repo/schema/custom-orders/hat-size";
import { customOrderFileExtensions } from "@repo/schema/custom-orders/settings";
import { z } from "zod";

import { isoTimestampSchema, moneyAmountSchema } from "../../shared/lib/index";
import { mediaProjectionSchema } from "../catalog/index";
import { addressOutputSchema, staffReceiverSchema } from "../customers/index";

const positiveIntSchema = z.number().int()
  .positive();
const basisPointsSchema = z.number().int()
  .min(0)
  .max(10_000);
const nonZeroAdjustmentSchema = z.number().int()
  .safe()
  .refine((value) => value !== 0, "مبلغ را وارد کنید؛ صفر قبول نیست.");

const quantityTierSchema = z.object({
  discountBasisPoints: z.number().int()
    .min(1)
    .max(10_000),
  minimumQuantity: positiveIntSchema,
});

const taxSnapshotSchema = z.object({
  pricesIncludeTax: z.boolean(),
  rateBasisPoints: basisPointsSchema,
});

export const customOrderCatalogSchema = z.object({
  decorationMethods: z.array(z.object({
    id: decorationMethodEntity.idSchema,
    title: z.string().min(1),
    unitPrice: moneyAmountSchema,
  })),
  fabrics: z.array(z.object({
    boltLengthCm: positiveIntSchema,
    boltPrice: moneyAmountSchema,
    colors: z.array(z.object({
      available: z.boolean(),
      code: z.string().min(1),
      hex: z.string().regex(/^#[0-9a-f]{6}$/i),
      title: z.string().min(1),
    })),
    id: fabricEntity.idSchema,
    title: z.string().min(1),
  })),
  models: z.array(z.object({
    allowedFabricIds: z.array(fabricEntity.idSchema),
    allowedSizeIds: z.array(hatSizeEntity.idSchema),
    consumptionCm: positiveIntSchema,
    description: z.string().nullable(),
    id: hatModelEntity.idSchema,
    image: mediaProjectionSchema,
    laborPrice: moneyAmountSchema,
    minimumOrderQuantity: positiveIntSchema,
    placements: z.array(z.object({
      allowedMethodIds: z.array(decorationMethodEntity.idSchema),
      code: z.string().min(1),
      title: z.string().min(1),
    })),
    slug: z.string().min(1),
    title: z.string().min(1),
  })),
  settings: z.object({
    allowedFileExtensions: z.array(z.enum(customOrderFileExtensions)),
    depositRateBasisPoints: z.number().int()
      .min(1)
      .max(10_000),
    depositTimeoutHours: z.number().int()
      .min(1)
      .max(168),
    fullBoltDiscountBasisPoints: basisPointsSchema,
    maxFileSizeMb: z.number().int()
      .min(1)
      .max(20),
    quantityTiers: z.array(quantityTierSchema),
    tax: z.object({
      enabled: z.boolean(),
      pricesIncludeTax: z.boolean(),
      rateBasisPoints: basisPointsSchema,
    }),
  }),
  shippingMethods: z.array(z.object({
    deliveryEstimate: z.string(),
    description: z.string().nullable(),
    id: shippingMethodEntity.idSchema,
    paymentMode: z.enum(shippingPaymentModes),
    price: moneyAmountSchema,
    provider: z.enum(shippingProviders),
    provinces: z.array(z.string()),
    title: z.string().min(1),
  })),
  sizes: z.array(z.object({
    id: hatSizeEntity.idSchema,
    title: z.string().min(1),
  })),
});

export type CustomOrderCatalog = z.infer<typeof customOrderCatalogSchema>;

const colorSizeInputSchema = z.object({
  quantity: positiveIntSchema,
  sizeId: hatSizeEntity.idSchema,
});

const colorInputSchema = z.object({
  code: z.string().trim()
    .min(1)
    .max(64),
  sizes: z.array(colorSizeInputSchema).min(1)
    .superRefine((sizes, ctx) => {
      const seen = new Set<number | string>();

      for (const [index, size] of sizes.entries()) {
        if (seen.has(size.sizeId)) {
          ctx.addIssue({
            code: "custom",
            message: "سایز تکراری در یک رنگ مجاز نیست.",
            path: [index, "sizeId"],
          });
        }
        seen.add(size.sizeId);
      }
    }),
});

const placementInputSchema = z.object({
  code: z.string().trim()
    .min(1)
    .max(64),
  methodId: decorationMethodEntity.idSchema,
});

export const createCustomOrderInputSchema = z.object({
  addressId: addressEntity.idSchema,
  colors: z.array(colorInputSchema).min(1)
    .superRefine((colors, ctx) => {
      const seen = new Set<string>();

      for (const [index, color] of colors.entries()) {
        if (seen.has(color.code)) {
          ctx.addIssue({
            code: "custom",
            message: "کد رنگ تکراری مجاز نیست.",
            path: [index, "code"],
          });
        }
        seen.add(color.code);
      }
    }),
  expectedDepositAmount: moneyAmountSchema,
  expectedOrderTotal: moneyAmountSchema,
  fabricId: fabricEntity.idSchema,
  idempotencyKey: z.uuid(),
  modelId: hatModelEntity.idSchema,
  notes: z.string().trim()
    .max(customOrderBounds.notes.maxLength)
    .nullable()
    .optional(),
  placements: z.array(placementInputSchema).superRefine((placements, ctx) => {
    const seen = new Set<string>();

    for (const [index, placement] of placements.entries()) {
      if (seen.has(placement.code)) {
        ctx.addIssue({
          code: "custom",
          message: "کد جایگاه تکراری مجاز نیست.",
          path: [index, "code"],
        });
      }
      seen.add(placement.code);
    }
  }),
  shippingMethodId: shippingMethodEntity.idSchema,
});

export type CreateCustomOrderInput = z.infer<typeof createCustomOrderInputSchema>;

const colorLineQuoteSchema = z.object({
  colorCode: z.string().min(1),
  fullBolts: z.boolean(),
  lineTotal: moneyAmountSchema,
  nextFullBolt: z.object({
    additionalQuantity: positiveIntSchema,
    projectedUnitPrice: moneyAmountSchema,
  }).nullable(),
  quantity: positiveIntSchema,
});

export const customOrderQuoteSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("below-minimum"),
    minimumOrderQuantity: positiveIntSchema,
    totalQuantity: positiveIntSchema,
  }),
  z.object({
    appliedTier: quantityTierSchema.nullable(),
    capacity: positiveIntSchema,
    depositAmount: moneyAmountSchema,
    goodsTotal: moneyAmountSchema,
    kind: z.literal("quote"),
    lines: z.array(colorLineQuoteSchema).min(1),
    nextTier: quantityTierSchema.nullable(),
    orderTotal: moneyAmountSchema,
    taxAddedToTotal: moneyAmountSchema,
    taxAmount: moneyAmountSchema,
    taxSnapshot: taxSnapshotSchema.nullable(),
    totalQuantity: positiveIntSchema,
  }),
]);

export type CustomOrderQuote = z.infer<typeof customOrderQuoteSchema>;

export const customOrderConflictSchema = z.object({
  quote: customOrderQuoteSchema,
  reason: z.literal("price-changed"),
});

export type CustomOrderConflict = z.infer<typeof customOrderConflictSchema>;

export const customOrderCustomerActions = ["pay-deposit", "pay-balance"] as const;

export const customOrderSummarySchema = z.object({
  availableActions: z.array(z.enum(customOrderCustomerActions)),
  createdAt: isoTimestampSchema,
  depositAmount: moneyAmountSchema,
  depositDeadline: isoTimestampSchema,
  fabricTitle: z.string().min(1),
  id: customOrderEntity.idSchema,
  modelTitle: z.string().min(1),
  number: z.string().min(1),
  orderTotal: moneyAmountSchema,
  status: customOrderEntity.fields.status.schema,
  totalQuantity: positiveIntSchema,
});

export type CustomOrderSummary = z.infer<typeof customOrderSummarySchema>;

const customOrderShippingMethodSchema = z.object({
  deliveryEstimate: z.string(),
  paymentMode: z.enum(shippingPaymentModes).nullable(),
  provider: z.enum(shippingProviders).nullable(),
  title: z.string(),
});

const customOrderAdjustmentSummarySchema = z.object({
  amount: nonZeroAdjustmentSchema,
  createdAt: isoTimestampSchema,
  id: customOrderAdjustmentEntity.idSchema,
  reason: z.string().min(1),
});

/** What a custom-order payment pays for: the deposit at placement or the balance before shipping; `full` is an order's. */
export const customOrderPaymentPurposeSchema = z.enum(paymentPurposes).exclude(["full"]);

export type CustomOrderPaymentPurpose = z.infer<typeof customOrderPaymentPurposeSchema>;

const customOrderPaymentSummarySchema = z.object({
  amount: moneyAmountSchema,
  createdAt: isoTimestampSchema,
  id: paymentEntity.idSchema,
  purpose: customOrderPaymentPurposeSchema.nullable(),
  status: paymentEntity.fields.status.schema,
});

export const customOrderDetailSchema = customOrderSummarySchema.extend({
  address: addressOutputSchema.omit({ id: true, isDefault: true, label: true, }),
  adjustments: z.array(customOrderAdjustmentSummarySchema),
  adjustmentTotal: z.number().int(),
  balanceAmount: z.number().int(),
  /** The balance money captured so far: the paid amount of every balance payment. */
  balancePaid: moneyAmountSchema,
  cancellationReason: z.string().nullable(),
  cancelledAt: isoTimestampSchema.nullable(),
  configurationSnapshot: configurationSnapshotSchema,
  deliveredAt: isoTimestampSchema.nullable(),
  depositPaid: moneyAmountSchema,
  depositRateBasisPoints: z.number().int()
    .min(1)
    .max(10_000),
  files: z.array(z.object({
    active: z.boolean(),
    id: customOrderFileEntity.idSchema,
    placementCode: z.string().min(1),
    replacedAt: isoTimestampSchema.nullable(),
    replacementReason: z.string().nullable(),
  })),
  goodsTotal: moneyAmountSchema,
  notes: z.string().nullable(),
  payments: z.array(customOrderPaymentSummarySchema),
  shippedAt: isoTimestampSchema.nullable(),
  shippingAmount: moneyAmountSchema,
  shippingMethod: customOrderShippingMethodSchema,
  taxAddedToTotal: moneyAmountSchema,
  taxAmount: moneyAmountSchema,
  taxSnapshot: taxSnapshotSchema.nullable(),
  trackingCode: z.string().nullable(),
  trackingUrl: z.url().nullable(),
});

export type CustomOrderDetail = z.infer<typeof customOrderDetailSchema>;

export const staffCustomOrderActions = [
  "design-review",
  "in-production",
  "awaiting-balance",
  "ready-to-ship",
  "shipped",
  "delivered",
  "cancel",
  "add-adjustment",
  "replace-file",
  "set-tracking-code",
] as const;

export const customOrderStaffViewSchema = z.object({
  actions: z.array(z.enum(staffCustomOrderActions)),
  adjustments: z.array(customOrderAdjustmentSummarySchema.extend({
    actorName: z.string(),
  })),
  adjustmentTotal: z.number().int(),
  balanceAmount: z.number().int(),
  /** The balance money captured so far: the paid amount of every balance payment. */
  balancePaid: moneyAmountSchema,
  configurationSnapshot: configurationSnapshotSchema,
  customer: z.object({
    fullName: z.string(),
    id: customerEntity.idSchema,
    phone: z.string(),
  }),
  depositPaid: moneyAmountSchema,
  events: z.array(z.object({
    actor: customOrderEventEntity.fields.actor.schema,
    actorName: z.string(),
    createdAt: isoTimestampSchema,
    fromStatus: customOrderEventEntity.fields.fromStatus.schema,
    metadata: customOrderEventEntity.fields.metadata.schema,
    note: z.string().nullable(),
    toStatus: customOrderEventEntity.fields.toStatus.schema,
    type: customOrderEventEntity.fields.type.schema,
  })),
  files: z.array(z.object({
    active: z.boolean(),
    filename: z.string().min(1),
    id: customOrderFileEntity.idSchema,
    mimeType: z.string().min(1),
    placementCode: z.string().min(1),
    replacedAt: isoTimestampSchema.nullable(),
    replacementReason: z.string().nullable(),
    uploadedBy: z.object({
      id: z.string(),
      name: z.string(),
      type: z.enum(["customer", "staff"]),
    }),
  })),
  goodsTotal: moneyAmountSchema,
  notes: z.string().nullable(),
  order: customOrderSummarySchema.extend({
    trackingCode: z.string().nullable(),
    trackingUrl: z.url().nullable(),
  }),
  payments: z.array(customOrderPaymentSummarySchema),
  receiver: staffReceiverSchema,
  shippingAmount: moneyAmountSchema,
  shippingMethod: customOrderShippingMethodSchema,
  trackingRequired: z.boolean(),
});

export type CustomOrderStaffView = z.infer<typeof customOrderStaffViewSchema>;
