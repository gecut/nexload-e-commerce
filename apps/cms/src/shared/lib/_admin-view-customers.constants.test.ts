import type { CollectionConfig, Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { formOutline } from "../../../test/admin-form";
import configPromise from "../../payload.config";
import { mapFields } from "./_map-fields.util";

const { collections } = await configPromise;

function collection(slug: string) {
  const found = collections.find((candidate) => candidate.slug === slug);

  assert.ok(found, slug);

  return found as unknown as CollectionConfig;
}

/** Every field of a page by its path, containers without a name left out. */
function fieldsOf(slug: string): Map<string, Field> {
  const found = new Map<string, Field>();

  mapFields(collection(slug).fields, (field, path) => {
    if ("name" in field) found.set(path, field);

    return field;
  });

  return found;
}

function adminOf(slug: string, name: string) {
  const field = fieldsOf(slug).get(name);

  assert.ok(field, `${slug}.${name}`);

  return field.admin as Record<string, unknown> | undefined;
}

const section = (slug: string, label: string) => {
  const found = collection(slug).fields.find((field) => field.type === "group" && field.label === label);

  assert.ok(found?.type === "group", label);

  return found;
};

// Appendix A of the design. The four that open only from a parent keep the order of their entity. `createdAt` stands
// after its section and not in it, because Payload adds a second one when it finds none at the top of the form.
const outlines = {
  addresses: [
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
  "cart-items": ["cart", "variant", "quantity"],
  carts: ["customer", "status", "items"],
  customers: [
    { sidebar: ["status", "phoneVerifiedAt"] },
    { مشخصات: [["firstName", "lastName"], "phone", "addresses"] },
    { "سفارش‌ها": ["orders"] },
    { فعالیت: ["reviews", "wishlist", "carts"] },
  ],
  inquiries: [
    { پیام: ["subject", "message"] },
    "createdAt",
    { فرستنده: ["fullName", ["phone", "email"]] },
    { رسیدگی: ["status", "kind"] },
    { همکاری: [["businessName", "city"], "productCategories", ["monthlyCapacity", "website"]] },
  ],
  reviews: [
    { نظر: ["rating", "title", "body", "moderationActions", "status", "moderatedBy", "moderatedAt"] },
    { "خریدار و محصول": [["customer", "product"], "orderItem", "verifiedPurchase"] },
    "createdAt",
  ],
  "wishlist-items": ["customer", "product"],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    assert.deepEqual(formOutline(collection(slug).fields), expected);
  });
}

test("the three jobs of a customer page are tabs", () => {
  const [tabs, ...others] = collection("customers").fields.filter(({ type }) => type === "tabs");

  assert.ok(tabs?.type === "tabs");
  assert.deepEqual(tabs.tabs.map(({ label }) => label), ["مشخصات", "سفارش‌ها", "فعالیت"]);
  assert.deepEqual(others, []);
});

test("the list of reviews has the columns, the search and the order of the design", () => {
  const { admin, defaultSort } = collection("reviews");

  assert.deepEqual(admin?.defaultColumns, ["product", "status", "rating", "body", "customer", "createdAt"]);
  assert.deepEqual(admin.listSearchableFields, ["body", "title"]);
  assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  assert.equal(defaultSort, "-createdAt");
});

test("the tables of a customer and of a cart have their columns, and only an address can be added", () => {
  const joinsOf = (slug: string) => Object.fromEntries([...fieldsOf(slug)].flatMap(([name, field]) => (
    field.type === "join" ? [[name, { canAdd: field.admin?.allowCreate, columns: field.admin?.defaultColumns }]] : []
  )));

  assert.deepEqual(joinsOf("customers"), {
    addresses: { canAdd: true, columns: ["label", "recipientLastName", "city", "recipientPhone", "isDefault"] },
    // Payload hangs the button that opens a row on the first column only when it has no cell of its own.
    carts: { canAdd: false, columns: ["id", "updatedAt", "status"] },
    orders: { canAdd: false, columns: ["number", "status", "finalAmount", "createdAt"] },
    reviews: { canAdd: false, columns: ["product", "rating", "status", "createdAt"] },
    wishlist: { canAdd: false, columns: ["product", "createdAt"] },
  });
  assert.deepEqual(joinsOf("carts"), { items: { canAdd: false, columns: ["variant", "quantity"] } });
});

test("what the system or the two buttons write is read-only on the page", () => {
  for (const path of [
    "customers.phoneVerifiedAt",
    "inquiries.createdAt",
    "reviews.createdAt",
    "reviews.moderatedAt",
    "reviews.moderatedBy",
    "reviews.status",
  ]) {
    const [slug = "", name = ""] = path.split(".");

    assert.equal(adminOf(slug, name)?.readOnly, true, path);
  }
});

test("a decision on many reviews at once is not offered, because it would record nobody", () => {
  for (const name of ["moderatedAt", "moderatedBy", "status"]) {
    assert.equal(adminOf("reviews", name)?.disableBulkEdit, true, name);
  }
});

test("the buttons of a review are a component without data", () => {
  const field = fieldsOf("reviews").get("moderationActions");

  assert.equal(field?.type, "ui");
  assert.deepEqual(field.admin, {
    components: { Field: "@/admin/reviews/moderation-actions.comp.client#ModerationActions" },
    disableBulkEdit: true,
    disableListColumn: true,
  });
});

test("a message says that the panel sends no answer", () => {
  assert.equal(
    section("inquiries", "فرستنده").admin?.description,
    "خودتان تماس بگیرید یا ایمیل بزنید؛ از پنل پیامی فرستاده نمی‌شود.",
  );
});

test("only a supplier has the section about the cooperation, and its fields have no condition of their own", () => {
  const cooperation = section("inquiries", "همکاری");
  const isShownFor = (kind: string) => (
    cooperation.admin?.condition?.({ kind }, {}, { blockData: {}, operation: "update", path: [], user: null })
  );
  const conditional: string[] = [];

  assert.equal(isShownFor("supplier"), true);
  assert.equal(isShownFor("contact"), false);
  mapFields(cooperation.fields, (field, path) => {
    if (field.admin?.condition) conditional.push(path);

    return field;
  });
  assert.deepEqual(conditional, []);
});
