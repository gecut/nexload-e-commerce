import type { CollectionBeforeOperationHook, CollectionBeforeValidateHook, CollectionConfig, JoinField } from "payload";

import { discountEntity } from "@repo/schema/checkout/discount";
import { APIError } from "payload";
import { match } from "ts-pattern";

import { endOfTehranDay, nobody, serviceOrStaff, staffOnly, startOfTehranDay } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";
import { type DateInput, TEHRAN_TIME_ZONE, toValidDate } from "@nexload-sdk/persian/date";

import type { Discount } from "../../generated/payload-types";

import { validateDiscountScopeChange } from "./_discount-scope.before-change";

/**
 * A refusal that Payload shows at its field. It is no `ValidationError`: the edit form shows the message of an
 * `APIError` as it is, while the message of a `ValidationError` only names the field.
 */
const refusal = (path: keyof Discount, message: string) => new APIError(message, 400, { errors: [{ message, path, }], });

/** The first or the last moment of the day that a person chose, or `null` when the value is no date. */
function edgeOfChosenDay(
  name: "endsAt" | "startsAt",
  value: DateInput | null | undefined,
  edgeOf: (day: Date) => Date,
): Date | null {
  const day = toValidDate(value, { timeZone: TEHRAN_TIME_ZONE, });

  try {
    return day && edgeOf(day);
  }
  catch (error) {
    // The calendar knows the years from about 622 to 3177. The panel sends no other, but a call may.
    throw error instanceof RangeError
      ? refusal(name, "تاریخ شروع یا پایان درست نیست. تاریخ دیگری انتخاب کنید.")
      : error;
  }
}

const noPercentage = { basisPoints: null, maxDiscount: null, };
const noFixedAmount = { fixedAmount: null, };

/** What belongs to the other kind only. The page shows no box for it. */
const emptyForKind = (kind: unknown) => match(kind)
  .with("fixed", () => noPercentage)
  .with("percentage", () => noFixedAmount)
  // Open input: a call may send no kind, or a wrong one, and the checks below answer that.
  .otherwise(() => undefined);

/**
 * Empties what a person typed before they changed the kind. Payload sends a field without a box, too, and the checks
 * of the fields run before `validateDiscount`: they would refuse a value that nobody can see or correct.
 */
const dropOtherKind: CollectionBeforeOperationHook = ({ args, }) => {
  const data: unknown = "data" in args ? args.data : undefined;

  return typeof data === "object" && data !== null && "kind" in data
    ? { ...args, data: { ...data, ...emptyForKind(data.kind), }, }
    : args;
};

const validateDiscount: CollectionBeforeValidateHook = ({ data, originalDoc, }) => {
  const value = { ...originalDoc, ...data, };

  const patch = match(value.kind)
    .with("fixed", () => {
      if (!Number.isSafeInteger(value.fixedAmount) || value.fixedAmount <= 0) {
        throw refusal("fixedAmount", "مبلغ تخفیف را وارد کنید؛ صفر قبول نیست.");
      }

      return noPercentage;
    })
    .with("percentage", () => {
      if (!Number.isInteger(value.basisPoints)
        || value.basisPoints < 1
        || value.basisPoints > 10_000) {
        throw refusal("basisPoints", "درصد تخفیف باید بین ۰٫۰۱ تا ۱۰۰ باشد.");
      }
      // Not turned into "no cap": that would give more than the person typed.
      if (value.maxDiscount === 0) {
        throw refusal("maxDiscount", "سقف مبلغ تخفیف باید بیشتر از صفر باشد. اگر سقف ندارد، آن را خالی بگذارید.");
      }

      return noFixedAmount;
    })
    // Open input: a row or a call may have no kind. The column allows that, so nothing else asks for it.
    .otherwise(() => {
      throw refusal("kind", "برای «نوع تخفیف» یکی از گزینه‌ها را انتخاب کنید.");
    });

  Object.assign(value, patch);

  // A code runs for whole days in Tehran. What is no date stays as it is, and the check of its own field answers.
  const startsAt = edgeOfChosenDay("startsAt", value.startsAt, startOfTehranDay);
  // The shop refuses a code from `endsAt` on, so this is the last moment of the day and not its last minute.
  const endsAt = edgeOfChosenDay("endsAt", value.endsAt, endOfTehranDay);

  if (startsAt && endsAt && endsAt <= startsAt) {
    throw refusal("endsAt", "تاریخ پایان نباید قبل از تاریخ شروع باشد.");
  }
  Object.assign(
    value,
    startsAt && { startsAt: startsAt.toISOString(), },
    endsAt && { endsAt: endsAt.toISOString(), },
  );

  return value;
};

/** The goods of a code. The shop reads them on its own, so its reads of a code leave these tables out. */
const targetTables: JoinField[] = [
  {
    admin: { description: "اول کد را ذخیره کنید. بعد محصولات را اینجا اضافه کنید.", },
    collection: "discount-products",
    label: "محصولات مشمول تخفیف",
    maxDepth: 1,
    name: "targetProducts",
    on: "discount",
    type: "join",
  },
  {
    admin: { description: "اول کد را ذخیره کنید. بعد دسته‌بندی‌ها را اینجا اضافه کنید.", },
    collection: "discount-categories",
    label: "دسته‌بندی‌های مشمول تخفیف",
    maxDepth: 1,
    name: "targetCategories",
    on: "discount",
    type: "join",
  },
];

export const Discounts: CollectionConfig = {
  slug: "discounts",
  labels: { plural: "کدهای تخفیف", singular: "کد تخفیف", },
  defaultSort: "-createdAt",
  access: {
    create: staffOnly,
    delete: nobody,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: {
    description: "کدهایی که مشتری هنگام خرید وارد می‌کند. تاریخ، مبلغ و دفعات استفاده را اینجا تعیین کنید.",
    useAsTitle: "code",
  },
  fields: [...payloadFields(discountEntity).all(), ...targetTables],
  hooks: {
    beforeChange: [validateDiscountScopeChange],
    beforeOperation: [dropOtherKind],
    beforeValidate: [validateDiscount],
  },
};
