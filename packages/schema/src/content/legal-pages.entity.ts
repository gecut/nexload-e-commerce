import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/semantic-fields";
import { limitedText, seoFields } from "./page-kit";

// One source for the legal page keys: the contract, the CMS and the storefront iterate this tuple.
export const legalPageKeys = ["terms", "privacy", "returns"] as const;

export type LegalPageKey = (typeof legalPageKeys)[number];

// The seeded titles; the CMS reader falls back to them when a group was never saved.
export const legalPageDefaultTitles = {
  terms: "قوانین و مقررات",
  privacy: "حریم خصوصی",
  returns: "رویه بازگرداندن کالا",
} as const satisfies Record<LegalPageKey, string>;

// The fields of one legal page; each key in `legalPageKeys` is a group of these.
export const legalPageFields = {
  content: field.richText({ payload: { label: "محتوا", }, schema: z.unknown(), }),
  title: limitedText(120, { label: "عنوان", required: true, },),
  updatedOn: canonicalJalaliDate(
    "updatedOn", {
      nullable: true,
      overrides: { label: "تاریخ به‌روزرسانی", },
    }
  ),
  ...seoFields(),
} as const;

export const legalPagesEntity = defineEntity({
  name: "LegalPages",
  fields: {
    terms: field.group({ fields: legalPageFields, payload: { label: legalPageDefaultTitles.terms, }, }),
    privacy: field.group({ fields: legalPageFields, payload: { label: legalPageDefaultTitles.privacy, }, }),
    returns: field.group({ fields: legalPageFields, payload: { label: legalPageDefaultTitles.returns, }, }),
  },
});
