import type { CollectionConfig, Field } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { formOutline } from "../../../test/admin-form";
import configPromise from "../../payload.config";
import { mapFields } from "./_map-fields.util";

const { collections, editor } = await configPromise;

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

function fieldOf(slug: string, name: string) {
  const field = fieldsOf(slug).get(name);

  assert.ok(field, `${slug}.${name}`);

  return field;
}

const adminOf = (slug: string, name: string) => fieldOf(slug, name).admin as Record<string, unknown> | undefined;

// Appendix A of the design. The three that open only from a parent keep the order of their entity.
const outlines = {
  categories: [
    { sidebar: ["active", "showOnHome", "sortOrder"] },
    { مشخصات: ["title", "parent", "image", "description"] },
    { "لینک صفحه": ["slug"] },
    "children",
    "products",
  ],
  media: ["alt"],
  "product-categories": ["product", "category", "sortOrder"],
  "product-media": ["product", "media", "sortOrder", "isPrimary"],
  "product-tags": ["product", "tag"],
  "product-variants": [
    { sidebar: ["active"] },
    { مشخصات: ["product", ["title", "sku"]] },
    { "قیمت و موجودی": [["price", "compareAtPrice"], "stockQuantity"] },
    // The list is its own heading, so it stands in no section.
    "pricingTiers",
  ],
  products: [
    { sidebar: ["status", "reviewCount"] },
    { "نام و توضیحات": ["title", "description", "categories", "tags"] },
    { "مدل‌ها، قیمت و موجودی": ["variants"] },
    { تصویرها: ["media"] },
    { "لینک صفحه": ["slug"] },
  ],
  tags: [["title", "group"], "slug"],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    // The outline leaves out hidden fields, so the ones that Payload adds for a file are not in it.
    assert.deepEqual(formOutline(collection(slug).fields), expected);
  });
}

test("the four jobs of a product page are tabs", () => {
  const [tabs, ...others] = collection("products").fields.filter(({ type }) => type === "tabs");

  assert.ok(tabs?.type === "tabs");
  assert.deepEqual(
    tabs.tabs.map(({ label }) => label),
    ["نام و توضیحات", "مدل‌ها، قیمت و موجودی", "تصویرها", "لینک صفحه"],
  );
  assert.deepEqual(others, []);
});

// Appendix B, with the search fields and the sorts of before where it says so.
const lists = {
  categories: { columns: ["title", "active", "parent", "showOnHome"], search: ["title", "slug"], sort: "sortOrder" },
  // Nothing says how the pictures are sorted: Payload takes the newest first.
  media: { columns: ["filename", "alt", "createdAt"], search: ["filename", "alt"], sort: undefined },
  "product-variants": {
    columns: ["sku", "active", "product", "price", "stockQuantity", "title"],
    search: ["sku", "title", "product.title"],
    sort: "sku",
  },
  products: { columns: ["title", "status", "updatedAt"], search: ["title", "slug"], sort: "-updatedAt" },
  tags: { columns: ["title", "group"], search: ["title", "slug"], sort: "title" },
};

for (const [slug, { columns, search, sort }] of Object.entries(lists)) {
  test(`the list of ${slug} has the columns, the search and the sort of the design`, () => {
    const { admin, defaultSort } = collection(slug);

    assert.deepEqual(admin?.defaultColumns, columns);
    assert.deepEqual(admin.listSearchableFields, search);
    assert.equal(defaultSort, sort);
    assert.deepEqual(admin.pagination, { defaultLimit: 25, limits: [25, 50, 100] });
  });
}

test("the lists that open only from a parent have the columns of the design", () => {
  assert.deepEqual(collection("product-categories").admin?.defaultColumns, ["category", "product", "sortOrder"]);
  assert.deepEqual(collection("product-media").admin?.defaultColumns, ["media", "isPrimary", "sortOrder"]);
  assert.deepEqual(collection("product-tags").admin?.defaultColumns, ["tag", "product"]);
});

test("every table of a product and of a category has its columns and can take a new row", () => {
  const joinsOf = (slug: string) => Object.fromEntries([...fieldsOf(slug)].flatMap(([name, field]) => (
    field.type === "join" ? [[name, { canAdd: field.admin?.allowCreate, columns: field.admin?.defaultColumns }]] : []
  )));

  assert.deepEqual(joinsOf("products"), {
    categories: { canAdd: true, columns: ["category"] },
    media: { canAdd: true, columns: ["media", "isPrimary", "sortOrder"] },
    tags: { canAdd: true, columns: ["tag"] },
    variants: { canAdd: true, columns: ["title", "price", "stockQuantity", "active", "sku"] },
  });
  assert.deepEqual(joinsOf("categories"), {
    children: { canAdd: true, columns: ["title", "active"] },
    products: { canAdd: true, columns: ["product", "sortOrder"] },
  });
});

test("each table of a product says what to do with it", () => {
  const helpOf = (name: string) => adminOf("products", name)?.description;

  assert.equal(helpOf("categories"), "مشتری محصول را در این دسته‌بندی‌ها می‌بیند. حداقل یکی لازم است.");
  assert.equal(helpOf("media"), "تصویرهای محصول را اضافه کنید و یکی را «تصویر اصلی» کنید.");
  assert.equal(helpOf("tags"), "برچسب‌ها به مشتری کمک می‌کنند محصول را راحت‌تر پیدا کند.");
  assert.equal(
    helpOf("variants"),
    "برای هر رنگ یا سایز یک مدل بسازید و قیمت و موجودی آن را وارد کنید. محصول بدون مدل فروخته نمی‌شود.",
  );
});

test("the link of a page stands in the main area", () => {
  for (const slug of ["categories", "products", "tags"]) {
    for (const name of ["slug", "slugLock"]) {
      assert.equal(adminOf(slug, name)?.position, undefined, `${slug}.${name}`);
    }
  }
});

test("what no page of the shop reads is stored, but stands nowhere in the panel", () => {
  for (const path of [
    "categories.seoDescription",
    "categories.seoTitle",
    "media.caption",
    "products.ratingSum",
    "products.seoDescription",
    "products.seoTitle",
  ]) {
    const [slug = "", name = ""] = path.split(".");
    const admin = adminOf(slug, name);

    for (const option of ["disableBulkEdit", "disabled", "disableListColumn", "disableListFilter", "hidden"]) {
      assert.equal(admin?.[option], true, `${path} ${option}`);
    }
  }
});

test("the text of a product has an editor of its own", () => {
  const description = fieldOf("products", "description");

  assert.ok(description.type === "richText");
  assert.ok(description.editor);
  assert.notEqual(description.editor, editor);
});

test("of a picture only the name of its file may be a column", () => {
  const technical = [...fieldsOf("media")].filter(([path]) => (
    ["filesize", "height", "mimeType", "thumbnailURL", "url", "width"].includes(path) || path.startsWith("sizes.")
  ));

  assert.equal(technical.length, 6 + 3 * 7);
  for (const [path, field] of technical) {
    const admin = field.admin as Record<string, unknown> | undefined;

    assert.equal(admin?.disableListColumn, true, path);
    assert.equal(admin.disableListFilter, true, path);
    assert.equal(admin.hidden, true, path);
  }
  assert.notEqual(adminOf("media", "filename")?.disableListColumn, true);
});

test("the fields of a file keep the checks of Payload and have a name to read", () => {
  const mimeType = fieldOf("media", "mimeType");
  const { validate } = mimeType as { validate?: (value: string, options: object) => unknown };
  const options = { req: { t: (key: string) => key }, siblingData: { filename: "a.webp" } };

  assert.equal(validate?.("image/webp", options), true);
  assert.equal(validate("application/pdf", options), "error:invalidFileType");
  assert.ok((fieldOf("media", "url") as { hooks?: { beforeChange?: unknown[] } }).hooks?.beforeChange?.length);
  for (const name of ["filesize", "height", "width"]) {
    const { label } = fieldOf("media", name) as { label?: unknown };

    assert.ok(typeof label === "function", name);
  }
});
