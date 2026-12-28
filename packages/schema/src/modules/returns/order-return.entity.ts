import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate, inverseJoinField } from "../fields/index";
import {
  orderReturnBounds,
  returnReasonLabels,
  returnReasons,
  returnStatuses,
  returnStatusLabels
} from "./labels.constants";

/** The buttons of the panel write a decision together with its person and time; a change by hand would record nobody. */
const decision = { readOnly: true, };

/**
 * A request to send back one line of an order. It is a record and is never deleted: the required relations keep their
 * order, line and customer from being deleted too, and a colleague or a refund that goes away leaves the request behind.
 */
export const orderReturnEntity = defineEntity({
  name: "OrderReturn",
  fields: {
    order: field.relationship({
      payload: { index: true, label: "سفارش", },
      relationTo: "orders",
      required: true,
    }),
    orderItem: field.relationship({
      payload: { index: true, label: "کالا", },
      relationTo: "order-items",
      required: true,
    }),
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    quantity: field.number({
      integer: true,
      minimum: 1,
      payload: { label: "تعداد", },
      required: true,
      safe: true,
    }),
    reason: field.select({
      labels: returnReasonLabels,
      payload: { index: true, label: "دلیل مشتری", },
      required: true,
      values: returnReasons,
    }),
    description: field.textarea({
      ...orderReturnBounds.description,
      payload: { label: "توضیح مشتری", },
      required: true,
      trim: true,
    }),
    photos: inverseJoinField("return-photos", "orderReturn", "عکس‌های مشتری"),
    status: field.select({
      defaultValue: "pending",
      labels: returnStatusLabels,
      payload: {
        admin: { ...decision, description: "با دکمه‌های همین صفحه عوض می‌شود.", },
        index: true,
        label: "وضعیت",
      },
      required: true,
      values: returnStatuses,
    }),
    staffReply: field.textarea({
      ...orderReturnBounds.staffReply,
      nullable: true,
      payload: {
        admin: { ...decision, description: "مشتری این متن را در صفحه سفارش می‌بیند.", },
        label: "پاسخ به مشتری",
      },
      trim: true,
    }),
    decidedAt: canonicalJalaliDate("decidedAt", {
      nullable: true,
      overrides: { admin: decision, label: "زمان تصمیم", },
    }),
    decidedBy: field.relationship({
      nullable: true,
      payload: { admin: decision, label: "تصمیم‌گیرنده", maxDepth: 1, },
      relationTo: "staff",
    }),
    outcome: field.textarea({
      ...orderReturnBounds.outcome,
      nullable: true,
      payload: {
        admin: { ...decision, description: "در پایان چه شد؛ مثلاً کالا عوض شد. مشتری هم آن را می‌بیند.", },
        label: "نتیجه",
      },
      trim: true,
    }),
    closedAt: canonicalJalaliDate("closedAt", {
      nullable: true,
      overrides: { admin: decision, label: "زمان بستن درخواست", },
    }),
    closedBy: field.relationship({
      nullable: true,
      payload: { admin: decision, label: "بسته‌شده توسط", maxDepth: 1, },
      relationTo: "staff",
    }),
    refund: field.relationship({
      nullable: true,
      payload: {
        admin: { ...decision, description: "فقط اگر هنگام بستن درخواست، واریز پول هم ثبت شده باشد.", },
        label: "بازگشت وجه",
        maxDepth: 1,
        unique: true,
      },
      relationTo: "order-refunds",
    }),
  },
});
