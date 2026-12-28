import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug, inverseJoinField } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

export const categoryEntity = defineEntity({
  name: "Category",
  fields: {
    title: field.text({ payload: { label: "نام دسته‌بندی", }, required: true, trim: true, }),
    slug,
    slugLock,
    description: field.textarea({ nullable: true, payload: { label: "توضیحات", }, trim: true, }),
    image: field.upload({
      nullable: true,
      payload: {
        admin: { description: "مشتری این تصویر را کنار نام دسته‌بندی می‌بیند.", },
        label: "تصویر",
        maxDepth: 1,
      },
      relationTo: "media",
    }),
    parent: field.relationship({
      nullable: true,
      payload: {
        admin: { description: "اگر زیرمجموعه دسته‌بندی دیگری است، آن را انتخاب کنید. وگرنه خالی بگذارید.", },
        index: true,
        label: "دسته‌بندی بالاتر",
        maxDepth: 1,
      },
      relationTo: "categories",
    }),
    active: field.boolean({
      defaultValue: true,
      payload: {
        admin: { description: "اگر خاموش باشد، مشتری آن را نمی‌بیند.", },
        index: true,
        label: "فعال",
      },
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
      payload: {
        admin: { description: "عدد کوچک‌تر، زودتر دیده می‌شود.", },
        index: true,
        label: "ترتیب نمایش",
      },
    }),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { admin: { description: "حداکثر ۷۰ حرف. اگر خالی بماند، از نام دسته‌بندی ساخته می‌شود.", }, label: "عنوان در گوگل", },
      trim: true,
    }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { admin: { description: "حداکثر ۱۷۰ حرف. اگر خالی بماند، متن آماده دسته‌بندی‌ها نوشته می‌شود.", }, label: "توضیح در گوگل", },
      trim: true,
    }),
    children: inverseJoinField(
      "categories", "parent", "زیردسته‌ها"
    ),
    products: inverseJoinField(
      "product-categories", "category", "محصولات"
    ),
  },
});
