import { z } from "zod";

import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalSlug, inverseJoinField, searchKeyFromField } from "../fields/index";

const { slug, slugLock, } = canonicalSlug({
  source: "title",
  overrides: { slug: { index: true, required: true, unique: true, }, },
});

const lexicalDocumentSchema = z
  .object({
    root: z
      .object({
        children: z.array(z
          .object({
            type: z.string(),
            version: z.number().int(),
          })
          .passthrough()),
        direction: z.enum([
          "ltr",
          "rtl"
        ]).nullable(),
        format: z.enum([
          "left",
          "start",
          "center",
          "right",
          "end",
          "justify",
          ""
        ]),
        indent: z.number().int(),
        type: z.string(),
        version: z.number().int(),
      })
      .passthrough(),
  })
  .passthrough();

const serverOnly = () => false;

/** An approved-review aggregate: only the reviews collection hooks change it, through one SQL increment. */
function reviewAggregateField(label: string) {
  return field.number({
    defaultValue: 0,
    integer: true,
    minimum: 0,
    payload: {
      access: { create: serverOnly, update: serverOnly, },
      admin: { readOnly: true, },
      label,
    },
    required: true,
  });
}

export const productEntity = defineEntity({
  name: "Product",
  fields: {
    title: field.text({
      payload: {
        admin: { description: "مشتری همین نام را در سایت می‌بیند.", },
        label: "نام محصول",
      },
      required: true,
      trim: true,
    }),
    slug,
    slugLock,
    searchKey: searchKeyFromField("title"),
    description: field.richText({
      nullable: true,
      payload: {
        admin: { description: "آنچه مشتری قبل از خرید باید بداند؛ مثل جنس، اندازه و کاربرد.", },
        label: "توضیحات",
      },
      schema: lexicalDocumentSchema,
    }),
    status: field.select({
      defaultValue: "draft",
      labels: {
        draft: "پیش‌نویس",
        published: "منتشرشده",
        retired: "دیگر فروخته نمی‌شود",
      },
      payload: {
        admin: {
          description: "فقط محصول «منتشرشده» در سایت دیده می‌شود. برای انتشار، حداقل یک مدل فعال و یک دسته‌بندی لازم است.",
        },
        index: true,
        label: "وضعیت",
      },
      values: [
        "draft",
        "published",
        "retired"
      ] as const,
    }),
    // No page of the shop reads the two texts for Google, so the panel does not show them.
    seoTitle: field.text({ maxLength: 70, nullable: true, trim: true, }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      trim: true,
    }),
    variants: inverseJoinField(
      "product-variants",
      "product",
      "مدل‌ها",
      "برای هر رنگ یا سایز یک مدل بسازید و قیمت و موجودی آن را وارد کنید. محصول بدون مدل فروخته نمی‌شود."
    ),
    categories: inverseJoinField(
      "product-categories",
      "product",
      "دسته‌بندی‌ها",
      "مشتری محصول را در این دسته‌بندی‌ها می‌بیند. حداقل یکی لازم است."
    ),
    media: inverseJoinField(
      "product-media",
      "product",
      "تصویرها",
      "تصویرهای محصول را اضافه کنید و یکی را «تصویر اصلی» کنید."
    ),
    tags: inverseJoinField(
      "product-tags",
      "product",
      "برچسب‌ها",
      "برچسب‌ها به مشتری کمک می‌کنند محصول را راحت‌تر پیدا کند."
    ),
    reviewCount: reviewAggregateField("تعداد نظرهای تأییدشده"),
    ratingSum: reviewAggregateField("مجموع امتیازها"),
  },
});

export const createProductInput = productEntity.schema(({ pick, }) => pick(
  [
    "title",
    "slug",
    "slugLock",
    "description",
    "status",
    "seoTitle",
    "seoDescription"
  ], {
    optional: [
      "slug",
      "slugLock",
      "description",
      "status",
      "seoTitle",
      "seoDescription"
    ],
  }
));

export const updateProductInput = createProductInput.partial();

export const publicProductSchema = productEntity.schema(({ fields, z: schema, }) => schema.object({
  id: productEntity.idSchema,
  description: fields.description,
  slug: fields.slug,
  title: fields.title,
}));
