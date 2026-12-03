import type { CollectionBeforeValidateHook, CollectionConfig } from "payload";

import { discountEntity } from "@repo/schema/checkout/discount";
import { APIError } from "payload";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { serviceOrStaff, staffOnly } from "../access";
import { validateDiscountScopeChange } from "./discount-scope.hooks";

const validateDiscount: CollectionBeforeValidateHook = ({ data, originalDoc, }) => {
  const value = { ...originalDoc, ...data, };

  if (value.kind === "fixed") {
    if (!Number.isSafeInteger(value.fixedAmount) || value.fixedAmount <= 0) {
      throw new APIError("مبلغ تخفیف ثابت باید بیشتر از صفر باشد.", 400);
    }
    value.basisPoints = null;
    value.maxDiscount = null;
  } else if (value.kind === "percentage") {
    if (!Number.isInteger(value.basisPoints)
      || value.basisPoints < 1
      || value.basisPoints > 10_000) {
      throw new APIError("درصد تخفیف معتبر نیست.", 400);
    }
    value.fixedAmount = null;
  }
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
    delete: () => false,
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
