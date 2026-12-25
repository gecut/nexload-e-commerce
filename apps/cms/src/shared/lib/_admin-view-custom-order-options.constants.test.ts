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

function fieldOf(slug: string, name: string) {
  const found: Field[] = [];

  mapFields(collection(slug).fields, (field, path) => {
    if ("name" in field && path === name) found.push(field);

    return field;
  });

  assert.equal(found.length, 1, `${slug}.${name}`);

  return found[0] as Field & { index?: boolean; label?: unknown };
}

const adminOf = (slug: string, name: string) => fieldOf(slug, name).admin as Record<string, unknown> | undefined;

// Appendix A of the design.
const outlines = {
  "decoration-methods": [{ sidebar: ["active", "sortOrder"] }, "title", "unitPrice"],
  fabrics: [{ sidebar: ["active", "sortOrder"] }, "title", ["boltLengthCm", "boltPrice"], "colors"],
  "hat-models": [
    { sidebar: ["active", "sortOrder"] },
    { معرفی: ["title", "image", "description", "slug"] },
    { "تولید و قیمت": [["consumptionCm", "laborPrice"], "minimumOrderQuantity", "boltCapacityPreview"] },
    { "گزینه‌ها": ["allowedFabrics", "allowedSizes", "placements"] },
  ],
  "hat-sizes": [{ sidebar: ["active", "sortOrder"] }, "title"],
};

for (const [slug, expected] of Object.entries(outlines)) {
  test(`the page of ${slug} has the order of the design`, () => {
    assert.deepEqual(formOutline(collection(slug).fields), expected);
  });
}

// Appendix B, with the search fields and the sorts of before.
const lists = {
  "decoration-methods": { columns: ["title", "active", "unitPrice"], search: ["title"], sort: "sortOrder" },
  fabrics: { columns: ["title", "active", "boltPrice"], search: ["title"], sort: "sortOrder" },
  "hat-models": {
    columns: ["title", "active", "laborPrice", "minimumOrderQuantity"],
    search: ["title", "slug"],
    sort: "sortOrder",
  },
  "hat-sizes": { columns: ["title", "active"], search: ["title"], sort: "sortOrder" },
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

test("the line that counts the hats of a bolt has a name and is no column and no bulk edit", () => {
  const admin = adminOf("hat-models", "boltCapacityPreview");

  assert.equal(fieldOf("hat-models", "boltCapacityPreview").label, "از هر طاقه چند کلاه درمی‌آید؟");
  assert.equal(admin?.disableBulkEdit, true);
  assert.equal(admin.disableListColumn, true);
});
