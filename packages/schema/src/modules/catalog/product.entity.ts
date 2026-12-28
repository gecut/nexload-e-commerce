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

/** The storefront shows the order of the best sellers, never how many units were sold. */
const signedInOnly = ({ req, }: { req: { user?: unknown } }) => Boolean(req.user);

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
    brand: field.relationship({
      nullable: true,
      payload: {
        admin: { description: "مشتری می‌تواند محصولات هر برند را جدا ببیند. اگر برند ندارد، خالی بگذارید.", },
        index: true,
        label: "برند",
        maxDepth: 1,
      },
      relationTo: "brands",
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
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { admin: { description: "حداکثر ۷۰ حرف. اگر خالی بماند، از نام محصول ساخته می‌شود.", }, label: "عنوان در گوگل", },
      trim: true,
    }),
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { admin: { description: "حداکثر ۱۷۰ حرف. اگر خالی بماند، متن آماده محصولات نوشته می‌شود.", }, label: "توضیح در گوگل", },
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
    // Units sold in the last 30 days, for the order «پرفروش‌ترین». Only the job of the catalog writes it.
    salesScore: field.number({
      defaultValue: 0,
      integer: true,
      minimum: 0,
      payload: {
        access: { create: serverOnly, read: signedInOnly, update: serverOnly, },
        admin: { hidden: true, },
        index: true,
        label: "فروش ۳۰ روز گذشته",
      },
      required: true,
    }),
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
