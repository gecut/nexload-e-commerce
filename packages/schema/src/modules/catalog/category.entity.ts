import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug, inverseJoinField } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const categoryEntity = defineEntity({
  name: "Category",
  fields: {
    title: field.text({ required: true, trim: true, }),
    slug,
    slugLock,
    description: field.textarea({ nullable: true, trim: true, }),
    image: field.upload({
      nullable: true,
      payload: { label: "تصویر", maxDepth: 1, },
      relationTo: "media",
    }),
    parent: field.relationship({
      nullable: true,
      payload: { index: true, label: "دسته والد", maxDepth: 1, },
      relationTo: "categories",
    }),
    active: field.boolean({
      defaultValue: true,
      payload: { index: true, label: "فعال", },
    }),
    // The landing «دسته‌بندی‌ها» grid shows only categories with this tick (owner decision 2026-12-08).
    showOnHome: field.boolean({
      defaultValue: false,
      payload: { index: true, label: "نمایش در صفحه اصلی", },
    }),
    // Siblings in the header mega menu, the shop filter and the landing grid follow this order.
    sortOrder: field.number({
      defaultValue: 0,
      integer: true,
      payload: { index: true, label: "ترتیب نمایش", },
    }),
    seoTitle: field.text({ maxLength: 70, nullable: true, trim: true, }),
    seoDescription: field.textarea({ maxLength: 170, nullable: true, trim: true, }),
    children: inverseJoinField(
      "categories", "parent"
    ),
    products: inverseJoinField(
      "product-categories", "category"
    ),
  },
});
