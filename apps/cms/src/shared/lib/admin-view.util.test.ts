import type { CollectionConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import configPromise from "../../payload.config";
import { adminViews } from "./_admin-views.constants";
import { mapFields } from "./_map-fields.util";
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

const all = [
  { label: "پرداخت‌شده", value: "paid" },
  { label: "ارسال‌شده", value: "shipped" },
];
const withStatus = (admin?: CollectionConfig["admin"]): CollectionConfig => ({
  slug: "things",
  admin,
  // The layout step has put the field into a container before the list half is read.
  fields: [{ type: "row", fields: [{ name: "status", label: "وضعیت", type: "select", options: all }] }],
});
const statusTabs = (tabs: { label: string; value: string }[]) => ({
  clientProps: { label: "وضعیت", tabs },
  path: "@/admin/lists/status-tabs.comp.client#StatusTabs",
});

test("tabs stand above the table, with the words of the status and in the order of the entry", () => {
  const { admin } = applyListView(withStatus(), { columns: ["status"], tabs: ["shipped", "paid"] });

  assert.deepEqual(admin?.components, { beforeListTable: [statusTabs([...all].reverse())] });
});

test("our tabs take the place of the filter buttons of a package, and the other slots stay", () => {
  const { admin } = applyListView(
    withStatus({
      components: { beforeList: ["@/a#A"], beforeListTable: [{ path: "@nexload-sdk/payment/payload/client#SavedFilters" }] },
    }),
    { columns: ["status"], tabs: ["paid"] },
  );

  assert.deepEqual(admin?.components, {
    beforeList: ["@/a#A"],
    beforeListTable: [statusTabs([{ label: "پرداخت‌شده", value: "paid" }])],
  });
});

test("a tab that is no status stops the start and is named", () => {
  assert.throws(
    () => applyListView(withStatus(), { columns: ["status"], tabs: ["paid", "lost"] }),
    /things.*"lost"/u,
  );
  assert.throws(() => applyListView(collection, { columns: ["title"], tabs: ["paid"] }), /things.*"paid"/u);
});

test("a list without tabs keeps its slot", () => {
  const components = { beforeListTable: ["@/a#A"] };

  assert.deepEqual(applyListView(withStatus({ components }), { columns: ["status"] }).admin?.components, components);
});

// The words under the title come from the copy file, the columns from Appendix B of the design.
const lists = {
  "custom-orders": {
    columns: ["number", "status", "customerSnapshot", "orderTotal", "createdAt", "totalQuantity"],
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
    columns: ["number", "status", "customerSnapshot", "finalAmount", "createdAt"],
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

// The words of the copy file, «زبانه‌های بالای فهرست‌ها»; «همه» belongs to the component.
const tabWords = {
  "custom-orders": {
    "deposit-paid": "بیعانه پرداخت‌شده",
    "design-review": "در حال بررسی طرح",
    "in-production": "در حال تولید",
    "ready-to-ship": "آماده ارسال",
    shipped: "ارسال‌شده",
  },
  inquiries: { "in-review": "در حال بررسی", new: "تازه", resolved: "رسیدگی‌شده" },
  "order-refunds": { paid: "واریزشده", pending: "در انتظار واریز", rejected: "ردشده" },
  orders: {
    delivered: "تحویل‌شده",
    paid: "پرداخت‌شده",
    processing: "در حال آماده‌سازی",
    shipped: "ارسال‌شده",
  },
  reviews: { approved: "تأییدشده", pending: "در انتظار بررسی", rejected: "ردشده" },
};

for (const [slug, words] of Object.entries(tabWords)) {
  test(`the tabs of ${slug} have the words of its statuses`, async () => {
    const { collections } = await configPromise;
    const components = collections.find((candidate) => candidate.slug === slug)?.admin.components;
    const tabs = (adminViews[slug]?.list.tabs ?? []).map((value) => ({
      label: (words as Record<string, string>)[value],
      value,
    }));

    assert.equal(tabs.length, Object.keys(words).length);
    assert.deepEqual(components?.beforeListTable, [statusTabs(tabs as { label: string; value: string }[])]);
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

const childLists = {
  "custom-order-adjustments": ["customOrder", "amount", "reason", "actorName", "createdAt"],
  "custom-order-events": ["type", "actorName", "createdAt"],
  "custom-order-files": ["placementCode", "active", "replacedAt"],
  "order-events": ["type", "actorName", "createdAt"],
  "order-items": ["product", "quantity", "unitPrice", "lineTotal"],
  payments: ["purpose", "status", "paidAmount", "paidAt"],
};

test("the lists that open from an order have the columns of the design", async () => {
  const { collections } = await configPromise;
  const columnsOf = (slug: string) => collections.find((candidate) => candidate.slug === slug)?.admin.defaultColumns;

  for (const [slug, columns] of Object.entries(childLists)) {
    assert.deepEqual(columnsOf(slug), columns, slug);
  }
});

// What the copy file marks «(فنی)», chapter 4.
const technicalFields = {
  "custom-order-events": ["actorId", "metadata"],
  "custom-order-files": ["uploadedBy.actorId"],
  "order-events": ["actorId", "metadata"],
  "order-items": [
    "pricingSnapshot.discountBasisPoints",
    "productSnapshot.productId",
    "productSnapshot.slug",
    "productSnapshot.variantId",
  ],
  payments: [],
};

test("the pages that open from an order keep the technical fields to themselves", async () => {
  const { collections } = await configPromise;
  // Payload adds these to an upload after the plugins ran.
  const addedByPayload = new Set(["filename", "filesize", "height", "mimeType", "thumbnailURL", "url", "width"]);

  for (const [slug, expected] of Object.entries(technicalFields)) {
    const offForm: string[] = [];

    mapFields(collections.find((candidate) => candidate.slug === slug)?.fields ?? [], (field, path) => {
      const isTimestamp = path === "createdAt" || path === "updatedAt";

      if (field.admin && "hidden" in field.admin && field.admin.hidden && !isTimestamp && !addedByPayload.has(path)) {
        offForm.push(path);
      }

      return field;
    });
    assert.deepEqual(offForm.sort(), expected, slug);
  }
});
