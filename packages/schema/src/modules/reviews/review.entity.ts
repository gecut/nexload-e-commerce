import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { canonicalJalaliDate } from "../fields/index";

const CUSTOMER_WORDS = "متن مشتری است؛ آن را تغییر ندهید.";

/** The buttons of the panel write the decision together with its person and time; a change by hand would record nobody. */
const decision = { disableBulkEdit: true, readOnly: true, };

export const reviewEntity = defineEntity({
  name: "Review",
  fields: {
    customer: field.relationship({
      payload: { index: true, label: "مشتری", },
      relationTo: "customers",
      required: true,
    }),
    product: field.relationship({
      payload: { index: true, label: "محصول", },
      relationTo: "products",
      required: true,
    }),
    orderItem: field.relationship({
      payload: { index: true, label: "کالای خریداری‌شده", },
      nullable: true,
      relationTo: "order-items",
    }),
    verifiedPurchase: field.boolean({
      defaultValue: true,
      payload: { label: "این محصول را خریده است", },
    }),
    rating: field.number({
      integer: true,
      maximum: 5,
      minimum: 1,
      payload: { label: "امتیاز", },
      required: true,
    }),
    title: field.text({
      maxLength: 120,
      nullable: true,
      payload: { label: "عنوان نظر", admin: { description: CUSTOMER_WORDS, }, },
      trim: true,
    }),
    body: field.textarea({
      maxLength: 4_000,
      payload: { label: "متن نظر", admin: { description: CUSTOMER_WORDS, }, },
      required: true,
      trim: true,
    }),
    status: field.select({
      defaultValue: "pending",
      labels: { approved: "تأییدشده", pending: "در انتظار بررسی", rejected: "ردشده", },
      payload: {
        index: true,
        label: "وضعیت",
        admin: { ...decision, description: "با دکمه «تأیید نظر» یا «رد نظر» عوض می‌شود.", },
      },
      values: [
        "pending",
        "approved",
        "rejected"
      ] as const,
    }),
    moderatedBy: field.relationship({
      nullable: true,
      payload: { label: "بررسی‌کننده", maxDepth: 1, admin: decision, },
      relationTo: "staff",
    }),
    moderatedAt: canonicalJalaliDate(
      "moderatedAt", { nullable: true, overrides: { label: "زمان بررسی", admin: decision, }, }
    ),
  },
});

export const submitReviewInput = reviewEntity.schema(({ pick, }) => pick(
  [
    "customer",
    "product",
    "rating",
    "title",
    "body"
  ], { optional: ["title"], }
));
