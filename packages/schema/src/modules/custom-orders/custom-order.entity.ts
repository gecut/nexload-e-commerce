import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { storeSettingsBounds } from "../content/index";
import { addressSnapshotFields } from "../customers/index";
import {
  canonicalJalaliDate,
  canonicalMoney,
  inverseJoinField,
  ltrTextField,
} from "../fields/index";
import { customerSnapshotFields, shippingMethodSnapshotFields } from "../orders/index";
import { configurationSnapshotSchema } from "./configuration-snapshot.schema";

export const customOrderStatuses = [
  "awaiting-deposit",
  "deposit-paid",
  "design-review",
  "in-production",
  "awaiting-balance",
  "ready-to-ship",
  "shipped",
  "delivered",
  "cancelled",
  "expired",
] as const;

export type CustomOrderStatus = (typeof customOrderStatuses)[number];

/** Admin label of each status; the custom order's events reuse it for their before and after status. */
export const customOrderStatusLabels: Record<CustomOrderStatus, string> = {
  "awaiting-balance": "در انتظار تسویه حساب",
  "awaiting-deposit": "در انتظار پرداخت بیعانه",
  cancelled: "لغوشده",
  delivered: "تحویل‌شده",
  "deposit-paid": "بیعانه پرداخت‌شده",
  "design-review": "در حال بررسی طرح",
  expired: "منقضی‌شده",
  "in-production": "در حال تولید",
  "ready-to-ship": "آماده ارسال",
  shipped: "ارسال‌شده",
};

export const customOrderBounds = {
  cancellationReason: { maxLength: 500 },
  notes: { maxLength: 4_000 },
  number: { maxLength: 12, minLength: 12, pattern: /^NXC-\d{8}$/u },
  trackingCode: { maxLength: 64, minLength: 3, pattern: /^[A-Za-z0-9-]+$/u },
} as const;

export const customOrderEntity = defineEntity({
  name: "CustomOrder",
  fields: {
    number: ltrTextField({
      ...customOrderBounds.number,
      index: true,
      label: "شماره سفارش اختصاصی",
      required: true,
      unique: true,
    }),
    customer: field.relationship({
      payload: { index: true, label: "مشتری" },
      relationTo: "customers",
      required: true,
    }),
    idempotencyKey: ltrTextField({
      index: true,
      label: "کلید تکرارناپذیری",
      required: true,
    }),
    status: field.select({
      defaultValue: "awaiting-deposit",
      labels: customOrderStatusLabels,
      payload: { index: true, label: "وضعیت" },
      values: customOrderStatuses,
    }),
    depositDeadline: canonicalJalaliDate("depositDeadline", {
      overrides: { index: true, label: "مهلت پرداخت بیعانه", required: true },
    }),
    totalQuantity: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "تعداد کل" },
      required: true,
      safe: true,
    }),
    goodsTotal: canonicalMoney("goodsTotal", {
      overrides: { label: "جمع کالا (تومان)" },
    }),
    taxAmount: canonicalMoney("taxAmount", {
      overrides: { defaultValue: 0, label: "مالیات بر ارزش افزوده (تومان)" },
    }),
    taxAddedToTotal: canonicalMoney("taxAddedToTotal", {
      overrides: { defaultValue: 0, label: "مالیات اضافه‌شده به جمع (تومان)" },
    }),
    orderTotal: canonicalMoney("orderTotal", {
      overrides: { label: "مبلغ کل سفارش (تومان)" },
    }),
    depositRateBasisPoints: field.number({
      integer: true,
      maximum: 10_000,
      minimum: 1,
      payload: { label: "نرخ بیعانه (صدم درصد)" },
      required: true,
      safe: true,
    }),
    depositAmount: canonicalMoney("depositAmount", {
      overrides: { label: "مبلغ بیعانه (تومان)" },
    }),
    shippingAmount: canonicalMoney("shippingAmount", {
      overrides: { defaultValue: 0, label: "هزینه ارسال (تومان)" },
    }),
    adjustmentTotal: field.number({
      defaultValue: 0,
      integer: true,
      payload: { label: "جمع تعدیل‌ها (تومان)" },
      required: true,
      safe: true,
    }),
    taxSnapshot: field.group({
      fields: {
        rateBasisPoints: field.number({
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: { label: "نرخ (واحد پایه)" },
          required: true,
        }),
        pricesIncludeTax: field.boolean({
          payload: { label: "مالیات در قیمت‌ها لحاظ شده" },
          required: true,
        }),
      },
      nullable: true,
      payload: {
        label: "تصویر تنظیمات مالیات",
        admin: {
          condition: (_data, siblingData) => typeof siblingData.taxSnapshot?.rateBasisPoints === "number",
        },
        typescriptSchema: [({ jsonSchema }) => ({
          oneOf: [
            {
              ...jsonSchema,
              properties: {
                ...jsonSchema.properties,
                rateBasisPoints: { type: ["number", "null"] },
              },
            },
            { type: "null" },
          ],
        })],
      },
    }),
    customerSnapshot: field.group({
      fields: customerSnapshotFields,
      payload: { label: "تصویر مشتری" },
      required: true,
    }),
    shippingAddressSnapshot: field.group({
      fields: addressSnapshotFields,
      payload: { label: "تصویر نشانی ارسال" },
      required: true,
    }),
    shippingMethodSnapshot: field.group({
      fields: shippingMethodSnapshotFields,
      payload: { label: "تصویر روش ارسال" },
      required: true,
    }),
    configurationSnapshot: field.native({
      payload: {
        label: "تصویر پیکربندی سفارش",
        required: true,
        type: "json",
      },
      schema: configurationSnapshotSchema,
    }),
    notes: field.textarea({
      maxLength: customOrderBounds.notes.maxLength,
      nullable: true,
      payload: { label: "یادداشت سفارش" },
      trim: true,
    }),
    trackingCode: ltrTextField({
      ...customOrderBounds.trackingCode,
      index: true,
      label: "کد رهگیری مرسوله",
      nullable: true,
    }),
    cancellationReason: field.textarea({
      maxLength: customOrderBounds.cancellationReason.maxLength,
      nullable: true,
      payload: { label: "دلیل لغو" },
      trim: true,
    }),
    cancelledAt: canonicalJalaliDate("cancelledAt", {
      nullable: true,
      overrides: { label: "زمان لغو" },
    }),
    shippedAt: canonicalJalaliDate("shippedAt", {
      nullable: true,
      overrides: { label: "زمان ارسال" },
    }),
    deliveredAt: canonicalJalaliDate("deliveredAt", {
      nullable: true,
      overrides: { label: "زمان تحویل" },
    }),
    files: inverseJoinField("custom-order-files", "customOrder"),
    adjustments: inverseJoinField("custom-order-adjustments", "customOrder"),
    events: inverseJoinField("custom-order-events", "customOrder"),
    payments: inverseJoinField("payments", "customOrder"),
  },
});
