import type { CollectionBeforeValidateHook, CollectionConfig } from "payload";

import { discountEntity } from "@repo/schema/checkout/discount";
import { APIError } from "payload";
import { match } from "ts-pattern";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { nobody, serviceOrStaff, staffOnly } from "../../shared/lib/principal.access";
import { validateDiscountScopeChange } from "./discount-scope.hooks";

const validateDiscount: CollectionBeforeValidateHook = ({ data, originalDoc, }) => {
  const value = { ...originalDoc, ...data, };

  const patch = match(value.kind)
    .with("fixed", () => {
      if (!Number.isSafeInteger(value.fixedAmount) || value.fixedAmount <= 0) {
        throw new APIError("مبلغ تخفیف ثابت باید بیشتر از صفر باشد.", 400);
      }

      return { basisPoints: null, maxDiscount: null, };
    })
    .with("percentage", () => {
      if (!Number.isInteger(value.basisPoints)
        || value.basisPoints < 1
        || value.basisPoints > 10_000) {
        throw new APIError("درصد تخفیف معتبر نیست.", 400);
      }

      return { fixedAmount: null, };
    })
    // CollectionBeforeValidateHook receives untyped input before field validation runs.
    .otherwise(() => ({}));

  Object.assign(value, patch);
  if (new Date(value.endsAt).getTime() <= new Date(value.startsAt).getTime()) {
    throw new APIError("زمان پایان تخفیف باید بعد از زمان شروع باشد.", 400);
  }

  return value;
};

export const Discounts: CollectionConfig = {
  slug: "discounts",
  labels: { plural: "تخفیف‌ها", singular: "تخفیف", },
  defaultSort: "-createdAt",
  access: {
    create: staffOnly,
    delete: nobody,
    read: serviceOrStaff,
    update: staffOnly,
  },
  admin: {
    defaultColumns: ["code", "kind", "active", "startsAt", "endsAt"],
    group: "فروش و سفارش",
    listSearchableFields: ["code"],
    useAsTitle: "code",
  },
  fields: payloadFields(discountEntity).all(),
  hooks: {
    beforeChange: [validateDiscountScopeChange],
    beforeValidate: [validateDiscount],
  },
};
