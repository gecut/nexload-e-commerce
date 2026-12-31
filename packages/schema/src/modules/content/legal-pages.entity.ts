import * as z from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/index";
import { limitedText, seoFields } from "./page-kit.util";

// One source for the legal page keys: the contract, the CMS and the storefront iterate this tuple.
export const legalPageKeys = ["terms", "privacy", "returns"] as const;

export type LegalPageKey = (typeof legalPageKeys)[number];

// The seeded titles; the CMS reader falls back to them when a group was never saved.
export const legalPageDefaultTitles = {
  terms: "قوانین و مقررات",
  privacy: "حریم خصوصی",
  returns: "رویه بازگرداندن کالا",
} as const satisfies Record<LegalPageKey, string>;

/** What the panel calls the pages. The titles above are stored and shown on the site, so they stay as they are. */
export const legalPageLabels = {
  terms: "قوانین و مقررات",
  privacy: "حریم خصوصی",
  returns: "بازگرداندن کالا",
} as const satisfies Record<LegalPageKey, string>;

// The fields of one legal page; each key in `legalPageKeys` is a group of these.
export const legalPageFields = {
  content: field.richText({ payload: { label: "متن", }, schema: z.unknown(), }),
  title: limitedText(120, { label: "عنوان", required: true, },),
  updatedOn: canonicalJalaliDate(
    "updatedOn", {
      nullable: true,
      overrides: {
        admin: { description: "مشتری این تاریخ را بالای متن می‌بیند.", },
        label: "تاریخ آخرین تغییر",
      },
    }
  ),
  ...seoFields(),
} as const;

function legalPageGroup(key: LegalPageKey,) {
  return field.group({ fields: legalPageFields, payload: { label: legalPageLabels[key], }, },);
}

// One group per key; every group has the same type, so the mapped record keeps the exact key union.
const legalPageGroups = Object.fromEntries(
  legalPageKeys.map((key,) => [key, legalPageGroup(key,),] as const,),
) as Record<LegalPageKey, ReturnType<typeof legalPageGroup>>;

export const legalPagesEntity = defineEntity({
  name: "LegalPages",
  fields: legalPageGroups,
});
