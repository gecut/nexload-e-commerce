import { defineEntity, field } from "@nexload-sdk/payload-schema";
import { toPersianDigits } from "@nexload-sdk/persian/digits";

import {
  heroVariantLabels,
  heroVariants,
  homeBannerRule,
  homeSectionKeys,
  homeSections,
  type HomeSectionVariant,
  homeVariantLabels
} from "./home-sections.constants";
import { defaultHomeSections } from "./home-sections.service";

const sectionLabels = Object.fromEntries(
  homeSectionKeys.map((key) => [key, homeSections[key].label] as const)
) as Record<(typeof homeSectionKeys)[number], string>;

// A select knows one list for every row. Which variant fits which section is the rule in `homeSectionsProblem`.
const sectionVariants = Object.keys(homeVariantLabels) as HomeSectionVariant[];

const bannerHelp = toPersianDigits(
  `یک تصویر افقی با اندازه ${homeBannerRule.recommendedWidth} در ${homeBannerRule.recommendedHeight} انتخاب کنید. `
  + `تصویر کوچک‌تر با همین شکل هم پذیرفته می‌شود، تا ${homeBannerRule.minimumWidth} در ${homeBannerRule.minimumHeight}. `
  + "اگر خالی بماند، تصویر آماده سایت دیده می‌شود."
);

export const homePageEntity = defineEntity({
  name: "HomePage",
  fields: {
    heroVariant: field.select({
      defaultValue: "full",
      labels: heroVariantLabels,
      payload: { label: "شکل بخش اول", },
      required: true,
      values: heroVariants,
    }),
    sections: field.array({
      defaultValue: defaultHomeSections.map((section) => ({ ...section, })),
      fields: {
        key: field.select({
          labels: sectionLabels,
          payload: { label: "بخش", },
          required: true,
          values: homeSectionKeys,
        }),
        variant: field.select({
          labels: homeVariantLabels,
          payload: { label: "شکل", },
          required: true,
          values: sectionVariants,
        }),
        visible: field.boolean({
          defaultValue: true,
          payload: { label: "در صفحه اصلی دیده شود", },
          required: true,
        }),
      },
      payload: {
        admin: {
          description: "ترتیب بخش‌ها در سایت همین است. جای هر بخش را با «بالاتر» و «پایین‌تر» عوض کنید و بخشی را که لازم "
            + "ندارید پنهان کنید. بخشی که هنوز مطلب کافی ندارد، در سایت دیده نمی‌شود.",
        },
        label: "بخش‌های صفحه اصلی",
        labels: { plural: "بخش‌ها", singular: "بخش", },
      },
    }),
    bannerImage: field.upload({
      nullable: true,
      payload: {
        admin: { description: bannerHelp, },
        label: "تصویر بنر",
        maxDepth: 1,
      },
      relationTo: "media",
    }),
  },
});
