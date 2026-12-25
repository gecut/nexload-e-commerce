import type { CollectionConfig, Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { fixtureStaffUser } from "../../../test/commerce-fixtures";
import configPromise from "../../payload.config";
import { adminViews } from "./_admin-views.constants";
import { mapFields } from "./_map-fields.util";
import { applyFormView, applyListView, type FormEntry } from "./admin-view.util";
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

const fieldA: Field = { name: "a", type: "text" };
const fieldB: Field = { name: "b", type: "text", required: true };
const hiddenField: Field = { name: "secret", type: "text", admin: { hidden: true } };
const itemsJoin: Field = { name: "items", type: "join", collection: "order-items", on: "order" };
const cityField: Field = { name: "city", type: "text" };
const codeField: Field = { name: "code", type: "text" };
const addressGroup: Field = { name: "address", type: "group", label: "نشانی", fields: [cityField, codeField] };

const demo = (fields: Field[], form: FormEntry[]) => applyFormView(fields, form, "demo");
const refuses = (fields: Field[], form: FormEntry[], message: string) => {
  assert.throws(() => demo(fields, form), { message: `admin view "demo": ${message}` });
};

test("a form view refuses a field that does not exist", () => {
  refuses([fieldA], ["a", "x"], 'unknown field "x"');
  refuses([fieldA], ["a", { offForm: ["x"] }], 'unknown field "x"');
  refuses([addressGroup], [{ fields: ["city", "code", "x"], group: "address" }], 'unknown field "address.x"');
});

test("a form view refuses a field that stands in two places", () => {
  refuses([fieldA], ["a", "a"], 'field "a" is placed twice');
  refuses([fieldA], ["a", { fields: ["a"], section: "بخش" }], 'field "a" is placed twice');
  refuses([fieldA], [{ tabs: [{ fields: ["a"], label: "یک" }, { fields: ["a"], label: "دو" }] }], 'field "a" is placed twice');
  refuses([fieldA], [{ technical: ["a"] }, { offForm: ["a"] }], 'field "a" is placed twice');
  refuses([addressGroup], ["address", { fields: ["city", "code"], group: "address" }], 'field "address" is placed twice');
  refuses([addressGroup], [{ fields: ["city", "code", "city"], group: "address" }], 'field "address.city" is placed twice');
});

test("a form view refuses to leave a visible field out", () => {
  refuses([fieldA, fieldB], ["a"], 'field "b" is not placed');
  refuses([addressGroup], [{ fields: ["city"], group: "address" }], 'field "address.code" is not placed');
});

test("a join needs its own entry", () => {
  const message = 'join "items" needs { join }';

  refuses([itemsJoin], ["items"], message);
  refuses([fieldA, itemsJoin], [["a", "items"]], message);
  refuses([itemsJoin], [{ sidebar: ["items"] }], message);
});

test("a hidden field that no entry names comes last and stays as it is", () => {
  const [first, last] = demo([hiddenField, fieldA], ["a"]);

  assert.deepEqual(first, fieldA);
  assert.equal(last, hiddenField);

  const group: Field = { ...addressGroup, fields: [hiddenField, fieldA] };
  const [arranged] = demo([group], [{ fields: ["a"], group: "address" }]);

  assert.deepEqual(arranged, { ...group, fields: [fieldA, hiddenField] });
});

test("a hidden field that an entry places becomes visible", () => {
  const [placed] = demo([hiddenField], ["secret"]);

  assert.deepEqual(placed, { ...hiddenField, admin: { hidden: false } });
});

test("two names are a row, and a section is a group without a name", () => {
  assert.deepEqual(demo([fieldA, fieldB], [["a", "b"]]), [{ fields: [fieldA, fieldB], type: "row" }]);
  assert.deepEqual(demo([fieldA], [{ description: "راهنما", fields: ["a"], section: "بخش" }]), [
    { admin: { description: "راهنما" }, fields: [fieldA], label: "بخش", type: "group" },
  ]);
});

test("a section that says whether it is open can be folded", () => {
  for (const open of [false, true]) {
    assert.deepEqual(demo([fieldA], [{ fields: ["a"], open, section: "بخش" }]), [
      { admin: { initCollapsed: !open }, fields: [fieldA], label: "بخش", type: "collapsible" },
    ]);
  }
});

test("tabs have labels and no names", () => {
  assert.deepEqual(demo([fieldA, fieldB], [{ tabs: [{ fields: ["a"], label: "یک" }, { fields: ["b"], label: "دو" }] }]), [
    { tabs: [{ fields: [fieldA], label: "یک" }, { fields: [fieldB], label: "دو" }], type: "tabs" },
  ]);
});

test("a condition stands on the section, the tab or the row, and on no field in it", () => {
  const when = () => true;
  const fields: FormEntry[] = ["a", "b"];

  assert.equal(demo([fieldA, fieldB], [{ fields, section: "بخش", when }])[0]?.admin?.condition, when);
  assert.equal(demo([fieldA, fieldB], [{ fields, open: false, section: "بخش", when }])[0]?.admin?.condition, when);

  const [tabs] = demo([fieldA, fieldB], [{ tabs: [{ fields, label: "یک", when }] }]);

  assert.ok(tabs?.type === "tabs");
  assert.equal(tabs.tabs[0]?.admin?.condition, when);
  assert.deepEqual(demo([fieldA, fieldB], [{ row: fields, when }]), [
    { admin: { condition: when }, fields: [fieldA, fieldB], type: "row" },
  ]);
});

test("the sidebar belongs to the top level", () => {
  const [placed] = demo([fieldA], [{ sidebar: ["a"] }]);

  assert.equal(placed?.admin && "position" in placed.admin ? placed.admin.position : undefined, "sidebar");
  for (const form of [
    [{ fields: [{ sidebar: ["a"] }], section: "بخش" }],
    [{ tabs: [{ fields: [{ sidebar: ["a"] }], label: "یک" }] }],
    [{ technical: [{ sidebar: ["a"] }] }],
  ] satisfies FormEntry[][]) {
    refuses([fieldA], form, "{ sidebar } stands only at the top level");
  }
  refuses(
    [addressGroup],
    [{ fields: [{ sidebar: ["city", "code"] }], group: "address" }],
    "{ sidebar } stands only at the top level",
  );
});

test("a group keeps its name and its heading, and orders its own fields", () => {
  assert.deepEqual(demo([addressGroup], [{ fields: ["code", "city"], group: "address" }]), [
    { ...addressGroup, fields: [codeField, cityField] },
  ]);
  assert.deepEqual(demo([addressGroup], [{ fields: ["code", "city"], group: "address", label: false }]), [
    { ...addressGroup, fields: [codeField, cityField], label: false },
  ]);
  assert.deepEqual(demo([addressGroup], ["address"]), [addressGroup]);
});

test("a join has its columns, its order and no add button", () => {
  assert.deepEqual(demo([itemsJoin], [{ columns: ["quantity"], join: "items", sort: "-createdAt" }]), [
    { ...itemsJoin, admin: { allowCreate: false, defaultColumns: ["quantity"] }, defaultSort: "-createdAt" },
  ]);
  assert.deepEqual(demo([itemsJoin], [{ canAdd: true, columns: ["quantity"], join: "items" }]), [
    { ...itemsJoin, admin: { allowCreate: true, defaultColumns: ["quantity"] } },
  ]);
});

test("only support does not see the technical section", () => {
  const [section] = demo([fieldA], [{ technical: ["a"] }]);

  assert.ok(section?.type === "collapsible");
  assert.equal(section.label, "اطلاعات فنی");
  assert.equal(section.admin?.initCollapsed, true);
  assert.deepEqual(section.fields, [fieldA]);

  const isShownTo = (user: unknown) => (
    section.admin?.condition?.({}, {}, { blockData: {}, operation: "update", path: [], user } as never)
  );

  assert.equal(isShownTo(fixtureStaffUser("employee")), false);
  assert.equal(isShownTo(fixtureStaffUser("admin")), true);
  assert.equal(isShownTo({ active: true, collection: "service-accounts", id: 1, scopes: [] }), true);
  assert.equal(isShownTo(null), true);

  const [group] = demo([addressGroup], [{ fields: ["city", { technical: ["code"] }], group: "address" }]);

  assert.ok(group?.type === "group");
  assert.equal(group.fields[1]?.type, "collapsible");
});

test("a field off the form is hidden there and nowhere else", () => {
  assert.deepEqual(demo([fieldA, itemsJoin], [{ offForm: ["a", "items"] }]), [
    { ...fieldA, admin: { hidden: true } },
    { ...itemsJoin, admin: { hidden: true } },
  ]);
});

test("a removed field is nowhere in the panel", () => {
  assert.deepEqual(demo([fieldA], [{ removed: ["a"] }]), [
    {
      ...fieldA,
      admin: {
        disableBulkEdit: true,
        disabled: true,
        disableListColumn: true,
        disableListFilter: true,
        hidden: true,
      },
    },
  ]);
});

test("a component of the panel stands where the entry names it", () => {
  assert.deepEqual(demo([fieldA], [{ component: "@/a#B", ui: "x" }, "a"]), [
    {
      admin: { components: { Field: "@/a#B" }, disableBulkEdit: true, disableListColumn: true },
      name: "x",
      type: "ui",
    },
    fieldA,
  ]);
  refuses([fieldA], ["a", { component: "@/a#B", ui: "a" }], 'field "a" is placed twice');
  refuses([hiddenField], [{ component: "@/a#B", ui: "secret" }], 'field "secret" is placed twice');
});

test("the containers that a collection brings are opened", () => {
  const fields: Field[] = [
    { type: "tabs", tabs: [{ fields: [fieldA], label: "یک" }, { fields: [{ fields: [fieldB], type: "row" }], label: "دو" }] },
  ];

  assert.deepEqual(demo(fields, ["b", "a"]), [fieldB, fieldA]);
  refuses(fields, ["a"], 'field "b" is not placed');
});

test("a form view gives no field a condition and leaves its input alone", () => {
  const own = () => true;
  const conditional: Field = { ...hiddenField, admin: { condition: own, hidden: true } };
  const fields: Field[] = [conditional, fieldA, addressGroup, itemsJoin];
  const before = structuredClone([fieldA, addressGroup, itemsJoin]);
  const form: FormEntry[] = [
    { fields: ["secret"], section: "بخش", when: () => false },
    { tabs: [{ fields: [{ fields: ["city", { technical: ["code"] }], group: "address" }], label: "یک", when: () => false }] },
    { offForm: ["items"] },
    { removed: ["a"] },
  ];
  const withCondition: string[] = [];

  mapFields(demo(fields, form), (field, path) => {
    if ("name" in field && field.admin?.condition) {
      withCondition.push(path);
    }

    return field;
  });

  assert.deepEqual(withCondition, ["secret"]);
  assert.deepEqual(fields, [{ ...hiddenField, admin: { condition: own, hidden: true } }, ...before]);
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
