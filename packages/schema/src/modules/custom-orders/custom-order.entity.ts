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
import { customOrderStatusLabels } from "./labels.constants";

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
      label: "شماره سفارش",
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
      label: "کد داخلی ثبت",
      required: true,
    }),
    status: field.select({
      defaultValue: "awaiting-deposit",
      labels: customOrderStatusLabels,
      payload: { index: true, label: "وضعیت" },
      values: customOrderStatuses,
    }),
    depositDeadline: canonicalJalaliDate("depositDeadline", {
      overrides: {
        admin: { description: "اگر مشتری تا این زمان بیعانه را نپردازد، سفارش منقضی می‌شود." },
        index: true,
        label: "مهلت پرداخت بیعانه",
        required: true,
      },
    }),
    totalQuantity: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "تعداد کلاه" },
      required: true,
      safe: true,
    }),
    goodsTotal: canonicalMoney("goodsTotal", {
      overrides: { label: "جمع کالاها" },
    }),
    taxAmount: canonicalMoney("taxAmount", {
      overrides: { defaultValue: 0, label: "مالیات بر ارزش افزوده" },
    }),
    taxAddedToTotal: canonicalMoney("taxAddedToTotal", {
      overrides: { defaultValue: 0, label: "مالیات اضافه‌شده به مبلغ سفارش" },
    }),
    orderTotal: canonicalMoney("orderTotal", {
      overrides: { label: "مبلغ کل سفارش" },
    }),
    depositRateBasisPoints: field.number({
      integer: true,
      maximum: 10_000,
      minimum: 1,
      payload: { label: "درصد بیعانه" },
      required: true,
      safe: true,
    }),
    depositAmount: canonicalMoney("depositAmount", {
      overrides: { label: "مبلغ بیعانه" },
    }),
    shippingAmount: canonicalMoney("shippingAmount", {
      overrides: { defaultValue: 0, label: "هزینه ارسال" },
    }),
    adjustmentTotal: field.number({
      defaultValue: 0,
      integer: true,
      payload: { label: "جمع تغییرهای مبلغ (تومان)" },
      required: true,
      safe: true,
    }),
    taxSnapshot: field.group({
      fields: {
        rateBasisPoints: field.number({
          ...storeSettingsBounds.tax.rateBasisPoints,
          integer: true,
          payload: { label: "درصد مالیات" },
          required: true,
        }),
        pricesIncludeTax: field.boolean({
          payload: { label: "مالیات داخل قیمت‌ها حساب شده است" },
          required: true,
        }),
      },
      nullable: true,
      payload: {
        label: "مالیات هنگام سفارش",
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
      payload: { label: "خریدار" },
      required: true,
    }),
    shippingAddressSnapshot: field.group({
      fields: addressSnapshotFields,
      payload: { label: "نشانی تحویل" },
      required: true,
    }),
    shippingMethodSnapshot: field.group({
      fields: shippingMethodSnapshotFields,
      payload: { label: "روش ارسال" },
      required: true,
    }),
    configurationSnapshot: field.native({
      payload: {
        label: "مشخصات خام سفارش",
        required: true,
        type: "json",
      },
      schema: configurationSnapshotSchema,
    }),
    notes: field.textarea({
      maxLength: customOrderBounds.notes.maxLength,
      nullable: true,
      payload: { label: "یادداشت مشتری" },
      trim: true,
    }),
    trackingCode: ltrTextField({
      ...customOrderBounds.trackingCode,
      index: true,
      label: "کد رهگیری",
      nullable: true,
    }),
    cancellationReason: field.textarea({
      maxLength: customOrderBounds.cancellationReason.maxLength,
      nullable: true,
      payload: { label: "دلیل لغو (مشتری این متن را می‌بیند)" },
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
    files: inverseJoinField("custom-order-files", "customOrder", "فایل‌های طرح"),
    adjustments: inverseJoinField("custom-order-adjustments", "customOrder", "تغییرهای مبلغ"),
    events: inverseJoinField("custom-order-events", "customOrder", "تاریخچه سفارش"),
    payments: inverseJoinField("payments", "customOrder", "پرداخت‌ها"),
  },
});
