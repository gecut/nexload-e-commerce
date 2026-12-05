import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { discountScopeSchema } from "../checkout/discount.entity";
import {
  shippingPaymentModeLabels,
  shippingPaymentModes,
  shippingProviderLabels,
  shippingProviders,
  trackingUrlTemplateField
} from "../checkout/shipping-method.entity";
import { storeSettingsBounds } from "../content/store-settings.entity";
import { addressSnapshotFields } from "../customers/address.entity";
import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField,
  iranianMobileField,
  ltrTextField
} from "../fields/semantic-fields";

export const shippingMethodSnapshotFields = {
  code: field.text({ required: true, trim: true, }),
  deliveryEstimate: field.text({ required: true, trim: true, }),
  freeAbove: canonicalMoney(
    "freeAbove", { nullable: true, }
  ),
  paymentMode: field.select({
    labels: shippingPaymentModeLabels,
    nullable: true,
    payload: { label: "شیوه پرداخت هزینه ارسال", },
    values: shippingPaymentModes,
  }),
  price: canonicalMoney("price"),
  provider: field.select({
    labels: shippingProviderLabels,
    nullable: true,
    payload: { label: "شرکت ارسال", },
    values: shippingProviders,
  }),
  title: field.text({ required: true, trim: true, }),
  trackingUrlTemplate: trackingUrlTemplateField(),
} as const;

export const discountSnapshotFields = {
  amount: canonicalMoney("amount"),
  code: field.text({ required: true, trim: true, }),
  eligibleSubtotal: canonicalMoney("eligibleSubtotal"),
  kind: field.select({
    values: [
      "fixed",
      "percentage"
    ] as const,
  }),
  scope: field.select({ values: discountScopeSchema.options, }),
  value: field.number({ integer: true, minimum: 1, required: true, }),
} as const;

export const customerSnapshotFields = {
  firstName: field.text({ required: true, trim: true, }),
  lastName: field.text({ required: true, trim: true, }),
  phone: iranianMobileField({ required: true, }),
} as const;

// The status values and bounds the fields accept; the CMS lifecycle and the cancel contracts use the same constants.
export const orderStatuses = [
  "pending-payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "expired"
] as const;

// The actions an order summary offers its customer; the CMS lifecycle and the order contracts use the same list.
export const orderCustomerActions = ["cancel", "pay", "submit-refund-destination"] as const;

export const orderBounds = {
  cancellationReason: { maxLength: 500, },
  trackingCode: { minLength: 3, maxLength: 64, pattern: /^[A-Za-z0-9-]+$/u, },
} as const;

export const orderEntity = defineEntity({
  name: "Order",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    number: ltrTextField({
      index: true,
      label: "شماره سفارش",
      required: true,
      unique: true,
    }),
    idempotencyKey: ltrTextField({
      index: true,
      label: "کلید تکرارناپذیری",
      required: true,
    }),
    paymentDeadline: canonicalJalaliDate(
      "paymentDeadline", { overrides: { index: true, label: "مهلت پرداخت", required: true, }, }
    ),
    stockReleasedAt: canonicalJalaliDate(
      "stockReleasedAt", { nullable: true, overrides: { index: true, label: "زمان آزادسازی موجودی", }, }
    ),
    cancelledAt: canonicalJalaliDate(
      "cancelledAt", { nullable: true, overrides: { label: "زمان لغو", }, }
    ),
    cancellationReason: field.textarea({
      maxLength: orderBounds.cancellationReason.maxLength,
      nullable: true,
      payload: { label: "دلیل لغو", },
      trim: true,
    }),
    sourceCart: field.relationship({
      nullable: true,
      payload: { index: true, label: "سبد مبدأ", unique: true, },
      relationTo: "carts",
    }),
    status: field.select({
      defaultValue: "pending-payment",
      labels: {
        "pending-payment": "در انتظار پرداخت",
        paid: "پرداخت‌شده",
        processing: "در حال پردازش",
        shipped: "ارسال‌شده",
        delivered: "تحویل‌شده",
        cancelled: "لغوشده",
        expired: "منقضی‌شده",
      },
      payload: { index: true, label: "وضعیت", },
      values: orderStatuses,
    }),
    trackingCode: ltrTextField({
      ...orderBounds.trackingCode,
      index: true,
      label: "کد رهگیری مرسوله",
      nullable: true,
    }),
    shippedAt: canonicalJalaliDate(
      "shippedAt", { nullable: true, overrides: { label: "زمان ارسال", }, }
    ),
    deliveredAt: canonicalJalaliDate(
      "deliveredAt", { nullable: true, overrides: { label: "زمان تحویل", }, }
    ),
    subtotal: canonicalMoney("subtotal"),
    shippingAmount: canonicalMoney("shippingAmount"),
    discountAmount: canonicalMoney("discountAmount"),
    taxAmount: canonicalMoney(
      "taxAmount", { overrides: { defaultValue: 0, label: "مالیات بر ارزش افزوده", }, }
    ),
    finalAmount: canonicalMoney("finalAmount"),
    taxSnapshot: field.group({
      fields: {
        rateBasisPoints: field.number({
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: { label: "نرخ (واحد پایه)", },
          required: true,
        }),
        pricesIncludeTax: field.boolean({ payload: { label: "مالیات در قیمت‌ها لحاظ شده", }, required: true, }),
      },
      nullable: true,
      payload: {
        label: "تصویر تنظیمات مالیات",
        // Orders placed before the snapshot existed have none. The condition keeps the inner
        // columns nullable in PostgreSQL and skips the required checks while no snapshot is set.
        admin: { condition: (_data, siblingData) => typeof siblingData.taxSnapshot?.rateBasisPoints === "number", },
        // A null write is stored as the empty group, which reads back with a null rate
        // (order-tax-snapshot.ts): the type admits both.
        typescriptSchema: [({ jsonSchema, }) => ({
          oneOf: [
            { ...jsonSchema, properties: { ...jsonSchema.properties, rateBasisPoints: { type: ["number", "null"], }, }, },
            { type: "null", }
          ],
        })],
      },
    }),
    customerSnapshot: field.group({ fields: customerSnapshotFields, required: true, }),
    shippingAddressSnapshot: field.group({ fields: addressSnapshotFields, required: true, }),
    shippingMethodSnapshot: field.group({
      fields: shippingMethodSnapshotFields,
      required: true,
    }),
    discountSnapshot: field.native({
      payload: {
        label: "تصویر تخفیف",
        required: false,
        type: "json",
      },
      schema: z.object({
        amount: discountSnapshotFields.amount.schema,
        code: discountSnapshotFields.code.schema,
        eligibleSubtotal: discountSnapshotFields.eligibleSubtotal.schema,
        kind: discountSnapshotFields.kind.schema,
        scope: discountSnapshotFields.scope.schema,
        value: discountSnapshotFields.value.schema,
      }).nullable(),
    }),
    items: inverseJoinField(
      "order-items", "order"
    ),
    events: inverseJoinField(
      "order-events", "order"
    ),
    payment: inverseJoinField(
      "payments", "order"
    ),
  },
});
