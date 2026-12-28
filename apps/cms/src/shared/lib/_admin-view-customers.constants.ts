import type { AdminView } from "./admin-view.util";

import { listSearchFields } from "./list-search.util";

export const customerViews: Record<string, AdminView> = {
  addresses: {
    form: [
      "customer",
      "label",
      "recipientFirstName",
      "recipientLastName",
      "recipientPhone",
      "province",
      "city",
      "postalCode",
      "addressLine",
      "plaque",
      "unit",
      "isDefault",
    ],
    list: { columns: ["label", "recipientLastName", "city", "recipientPhone", "isDefault"] },
  },
  "cart-items": {
    form: ["cart", "variant", "quantity"],
    list: { columns: ["variant", "quantity"] },
  },
  carts: {
    form: [
      "customer",
      "status",
      { columns: ["variant", "quantity"], join: "items" },
      { offForm: ["anonymousSessionId"] },
    ],
    list: { columns: ["id", "updatedAt", "status"] },
  },
  customers: {
    form: [
      { sidebar: ["status", "phoneVerifiedAt"] },
      {
        tabs: [
          {
            fields: [
              ["firstName", "lastName"],
              "phone",
              {
                canAdd: true,
                columns: ["label", "recipientLastName", "city", "recipientPhone", "isDefault"],
                join: "addresses",
              },
            ],
            label: "مشخصات",
          },
          {
            fields: [{ columns: ["number", "status", "finalAmount", "createdAt"], join: "orders" }],
            label: "سفارش‌ها",
          },
          {
            fields: [
              { columns: ["product", "rating", "status", "createdAt"], join: "reviews" },
              { columns: ["product", "createdAt"], join: "wishlist" },
              // The first column has no cell of its own, because Payload hangs the button that opens a row on it.
              { columns: ["id", "updatedAt", "status"], join: "carts" },
            ],
            label: "فعالیت",
          },
        ],
      },
      { offForm: ["fullName"] },
    ],
    list: {
      columns: ["fullName", "status", "phone", "createdAt"],
      search: listSearchFields.customers,
    },
  },
  inquiries: {
    form: [
      { fields: ["subject", "message"], section: "پیام" },
      // The date ends the section above it. Payload looks for it only at the top of the form, and would add a second
      // one with a second index.
      "createdAt",
      {
        description: "خودتان تماس بگیرید یا ایمیل بزنید؛ از پنل پیامی فرستاده نمی‌شود.",
        fields: ["fullName", ["phone", "email"]],
        section: "فرستنده",
      },
      {
        fields: [
          "status",
          "kind",
          { component: "@/admin/inquiries/menu-refresh.comp.client#InquiryMenuRefresh", ui: "menuRefresh" },
        ],
        section: "رسیدگی",
      },
      {
        fields: [["businessName", "city"], "productCategories", ["monthlyCapacity", "website"]],
        section: "همکاری",
        when: (data) => data.kind === "supplier",
      },
    ],
    list: {
      columns: ["fullName", "status", "kind", "phone", "createdAt"],
      search: listSearchFields.inquiries,
      tabs: ["new", "in-review", "resolved"],
    },
  },
  reviews: {
    form: [
      {
        fields: [
          "rating",
          "title",
          "body",
          { component: "@/admin/reviews/moderation-actions.comp.client#ModerationActions", ui: "moderationActions" },
          "status",
          "moderatedBy",
          "moderatedAt",
        ],
        section: "نظر",
      },
      {
        fields: [["customer", "product"], "orderItem", "verifiedPurchase"],
        section: "خریدار و محصول",
      },
      // Outside the section for the same reason as in `inquiries`.
      "createdAt",
    ],
    list: {
      columns: ["product", "status", "rating", "body", "customer", "createdAt"],
      search: ["body", "title"],
      tabs: ["pending", "approved", "rejected"],
    },
  },
  "stock-alerts": {
    form: ["customer", "variant", "status", "requestedAt", "notifiedAt", "nextAttemptAt"],
    list: { columns: ["variant", "status", "customer", "requestedAt"] },
  },
  "wishlist-items": {
    form: ["customer", "product"],
    list: { columns: ["product", "createdAt"] },
  },
};
