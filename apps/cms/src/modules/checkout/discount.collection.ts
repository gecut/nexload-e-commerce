import type { CollectionBeforeValidateHook, CollectionConfig, JoinField } from "payload";

import { discountEntity } from "@repo/schema/checkout/discount";
import { APIError } from "payload";
import { match } from "ts-pattern";

import { endOfTehranDay, nobody, serviceOrStaff, staffOnly, startOfTehranDay } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";
import { type DateInput, TEHRAN_TIME_ZONE, toValidDate } from "@nexload-sdk/persian/date";

import { validateDiscountScopeChange } from "./_discount-scope.before-change";

/** The first or the last moment of the day that a person chose, or `null` when the value is no date. */
function edgeOfChosenDay(value: DateInput | null | undefined, edgeOf: (day: Date) => Date): Date | null {
  const day = toValidDate(value, { timeZone: TEHRAN_TIME_ZONE, });

  try {
    return day && edgeOf(day);
  }
  catch (error) {
    // The calendar knows the years from about 622 to 3177. The panel sends no other, but a call may.
    throw error instanceof RangeError
      ? new APIError("تاریخ شروع یا پایان درست نیست. تاریخ دیگری انتخاب کنید.", 400)
      : error;
  }
}

const validateDiscount: CollectionBeforeValidateHook = ({ data, originalDoc, }) => {
  const value = { ...originalDoc, ...data, };

  const patch = match(value.kind)
    .with("fixed", () => {
      if (!Number.isSafeInteger(value.fixedAmount) || value.fixedAmount <= 0) {
        throw new APIError("مبلغ تخفیف را وارد کنید؛ صفر قبول نیست.", 400);
      }

      return { basisPoints: null, maxDiscount: null, };
    })
    .with("percentage", () => {
      if (!Number.isInteger(value.basisPoints)
        || value.basisPoints < 1
        || value.basisPoints > 10_000) {
        throw new APIError("درصد تخفیف باید بین ۰٫۰۱ تا ۱۰۰ باشد.", 400);
      }
      // Not turned into "no cap": that would give more than the person typed.
      if (value.maxDiscount === 0) {
        throw new APIError("سقف مبلغ تخفیف باید بیشتر از صفر باشد. اگر سقف ندارد، آن را خالی بگذارید.", 400);
      }

      return { fixedAmount: null, };
    })
    // Open input: a row or a call may have no kind. The column allows that, so nothing else asks for it.
    .otherwise(() => {
      throw new APIError("برای «نوع تخفیف» یکی از گزینه‌ها را انتخاب کنید.", 400);
    });

  Object.assign(value, patch);

  // A code runs for whole days in Tehran. What is no date stays as it is, and the check of its own field answers.
  const startsAt = edgeOfChosenDay(value.startsAt, startOfTehranDay);
  // The shop refuses a code from `endsAt` on, so this is the last moment of the day and not its last minute.
  const endsAt = edgeOfChosenDay(value.endsAt, endOfTehranDay);

  if (startsAt && endsAt && endsAt <= startsAt) {
    throw new APIError("تاریخ پایان نباید قبل از تاریخ شروع باشد.", 400);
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
    beforeValidate: [validateDiscount],
  },
};
