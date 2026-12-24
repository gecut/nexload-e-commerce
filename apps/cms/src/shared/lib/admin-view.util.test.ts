import type { CollectionConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";
import { adminViews } from "./_admin-views.constants";
import { applyListView } from "./admin-view.util";
import { listSearchFields } from "./list-search.util";

const collection: CollectionConfig = {
  slug: "things",
  admin: { defaultColumns: ["id"], description: "متن خود فهرست", listSearchableFields: ["title"], useAsTitle: "title" },
  defaultSort: "title",
  fields: [{ name: "title", type: "text" }],
};

test("a list view sets the columns, the search and the page size, and keeps the rest", () => {
  assert.deepEqual(applyListView(collection, { columns: ["title", "status"], search: ["title", "code"] }), {
    ...collection,
    admin: {
      defaultColumns: ["title", "status"],
      description: "متن خود فهرست",
      listSearchableFields: ["title", "code"],
      pagination: { defaultLimit: 25, limits: [25, 50, 100] },
      useAsTitle: "title",
    },
  });
});

test("a list view without search fields keeps the ones of the collection", () => {
  assert.deepEqual(applyListView(collection, { columns: ["title"] }).admin?.listSearchableFields, ["title"]);
});

test("the hint of a list view stands under the title of the list", () => {
  assert.equal(applyListView(collection, { columns: ["title"], hint: "راهنما" }).admin?.description, "راهنما");
});

// The words under the title come from the copy file, the columns from Appendix B of the design.
const lists = {
  "custom-orders": {
    columns: ["number", "status", "customer", "orderTotal", "createdAt", "totalQuantity"],
    description:
      "سفارش را باز کنید تا طرح، مبلغ‌ها و کار بعدی را ببینید. برای جست‌وجو، شماره سفارش، نام یا موبایل خریدار یا کد رهگیری را بنویسید.",
    tabs: ["deposit-paid", "design-review", "in-production", "ready-to-ship", "shipped"],
  },
  customers: {
    columns: ["fullName", "status", "phone", "createdAt"],
    description: "مشتریان فروشگاه. برای پیدا کردن هر مشتری، شماره موبایل یا نام او را جست‌وجو کنید.",
    tabs: undefined,
  },
  inquiries: {
    columns: ["fullName", "status", "kind", "phone", "createdAt"],
    description:
      "پیام‌هایی که از فرم تماس یا فرم همکاری سایت رسیده است. بعد از جواب دادن، وضعیت را «رسیدگی‌شده» کنید.",
    tabs: ["new", "in-review", "resolved"],
  },
  orders: {
    columns: ["number", "status", "customer", "finalAmount", "createdAt"],
    description:
      "سفارش را باز کنید تا کار بعدی را ببینید. برای جست‌وجو، شماره سفارش، نام یا موبایل خریدار یا کد رهگیری را بنویسید.",
    tabs: ["paid", "processing", "shipped", "delivered"],
  },
} as const;

for (const slug of ["custom-orders", "customers", "inquiries", "orders"] as const) {
  test(`the list of ${slug} has the options of its view entry`, async () => {
    const { collections } = await configPromise;
    const admin = collections.find((candidate) => candidate.slug === slug)?.admin;

    assert.deepEqual(admin?.defaultColumns, lists[slug].columns);
    assert.equal(admin.description, lists[slug].description);
    assert.deepEqual(admin.listSearchableFields, listSearchFields[slug]);
    assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
    assert.deepEqual(adminViews[slug]?.list.tabs, lists[slug].tabs);
  });
}

test("the list of refunds shows the way to the order and keeps its own search", async () => {
  const { collections } = await configPromise;
  const admin = collections.find(({ slug }) => slug === "order-refunds")?.admin;

  assert.deepEqual(admin?.defaultColumns, ["id", "status", "amount", "orderLink", "createdAt", "cause"]);
  assert.equal(admin.listSearchableFields, undefined);
  assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  assert.deepEqual(adminViews["order-refunds"]?.list.tabs, ["pending", "paid", "rejected"]);
});
