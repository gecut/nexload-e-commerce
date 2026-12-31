import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { discountScopeSchema } from "../checkout/index";
import {
  shippingPaymentModeLabels,
  shippingPaymentModes,
  shippingProviderLabels,
  shippingProviders,
  trackingUrlTemplateField
} from "../checkout/index";
import { storeSettingsBounds } from "../content/index";
import { addressSnapshotFields } from "../customers/index";
import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField,
  iranianMobileField,
  ltrTextField
} from "../fields/index";
import { orderStatusLabels } from "./labels.constants";

export const shippingMethodSnapshotFields = {
  code: field.text({ payload: { label: "کد داخلی", }, required: true, trim: true, }),
  deliveryEstimate: field.text({ payload: { label: "زمان تقریبی تحویل", }, required: true, trim: true, }),
  freeAbove: canonicalMoney(
    "freeAbove", { nullable: true, overrides: { label: "رایگان برای خرید از", }, }
  ),
  paymentMode: field.select({
    labels: shippingPaymentModeLabels,
    nullable: true,
    payload: { label: "زمان پرداخت هزینه ارسال", },
    values: shippingPaymentModes,
  }),
  price: canonicalMoney("price", { overrides: { label: "هزینه ارسال", }, }),
  provider: field.select({
    labels: shippingProviderLabels,
    nullable: true,
    payload: { label: "شرکت ارسال", },
    values: shippingProviders,
  }),
  title: field.text({ payload: { label: "نام روش ارسال", }, required: true, trim: true, }),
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
  firstName: field.text({ payload: { label: "نام", }, required: true, trim: true, }),
  lastName: field.text({ payload: { label: "نام خانوادگی", }, required: true, trim: true, }),
  phone: iranianMobileField({ label: "شماره موبایل", required: true, }),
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
export const orderCustomerActions = ["cancel", "pay", "request-return", "submit-refund-destination"] as const;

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
      label: "کد داخلی ثبت",
      required: true,
    }),
    paymentDeadline: canonicalJalaliDate(
      "paymentDeadline", {
        overrides: {
          admin: { description: "اگر مشتری تا این زمان پرداخت نکند، سفارش منقضی می‌شود.", },
          index: true,
          label: "مهلت پرداخت",
          required: true,
        },
      }
    ),
    stockReleasedAt: canonicalJalaliDate(
      "stockReleasedAt", { nullable: true, overrides: { index: true, label: "زمان برگشت کالا به موجودی", }, }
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
      payload: { index: true, label: "سبد خرید این سفارش", unique: true, },
      relationTo: "carts",
    }),
    status: field.select({
      defaultValue: "pending-payment",
      labels: orderStatusLabels,
      payload: { index: true, label: "وضعیت", },
      values: orderStatuses,
    }),
    trackingCode: ltrTextField({
      ...orderBounds.trackingCode,
      index: true,
      label: "کد رهگیری",
      nullable: true,
    }),
    shippedAt: canonicalJalaliDate(
      "shippedAt", { nullable: true, overrides: { label: "زمان ارسال", }, }
    ),
    deliveredAt: canonicalJalaliDate(
      "deliveredAt", { nullable: true, overrides: { label: "زمان تحویل", }, }
    ),
    subtotal: canonicalMoney("subtotal", { overrides: { label: "جمع کالاها", }, }),
    shippingAmount: canonicalMoney("shippingAmount", { overrides: { label: "هزینه ارسال", }, }),
    discountAmount: canonicalMoney("discountAmount", { overrides: { label: "مبلغ تخفیف", }, }),
    taxAmount: canonicalMoney(
      "taxAmount", { overrides: { defaultValue: 0, label: "مالیات بر ارزش افزوده", }, }
    ),
    finalAmount: canonicalMoney("finalAmount", { overrides: { label: "مبلغ نهایی", }, }),
    taxSnapshot: field.group({
      fields: {
        rateBasisPoints: field.number({
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: { label: "درصد مالیات", },
          required: true,
        }),
        pricesIncludeTax: field.boolean({ payload: { label: "مالیات داخل قیمت‌ها حساب شده است", }, required: true, }),
      },
      nullable: true,
      payload: {
        label: "مالیات هنگام سفارش",
        // Orders placed before the snapshot existed have none. The condition keeps the inner
        // columns nullable in PostgreSQL and skips the required checks while no snapshot is set.
        admin: { condition: (_data, siblingData) => typeof siblingData.taxSnapshot?.rateBasisPoints === "number", },
        // A null write is stored as the empty group, which reads back with a null rate
        // (tax-snapshot.util.ts): the type admits both.
        typescriptSchema: [({ jsonSchema, }) => ({
          oneOf: [
            { ...jsonSchema, properties: { ...jsonSchema.properties, rateBasisPoints: { type: ["number", "null"], }, }, },
            { type: "null", }
          ],
        })],
      },
    }),
    customerSnapshot: field.group({ fields: customerSnapshotFields, payload: { label: "خریدار", }, required: true, }),
    shippingAddressSnapshot: field.group({
      fields: addressSnapshotFields,
      payload: { label: "نشانی تحویل", },
      required: true,
    }),
    shippingMethodSnapshot: field.group({
      fields: shippingMethodSnapshotFields,
      payload: { label: "روش ارسال", },
      required: true,
    }),
    discountSnapshot: field.native({
      payload: {
        label: "تخفیف هنگام سفارش",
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
      "order-items", "order", "کالاها"
    ),
    events: inverseJoinField(
      "order-events", "order", "تاریخچه سفارش"
    ),
    payment: inverseJoinField(
      "payments", "order", "پرداخت"
    ),
  },
});
