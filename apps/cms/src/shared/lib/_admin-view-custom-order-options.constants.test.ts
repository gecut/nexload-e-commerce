import assert from "node:assert/strict";
import test from "node:test";

import { formOutline, pagesOf } from "../../../test/admin-form";
import configPromise from "../../payload.config";

const { adminOf, collection, fieldOf } = pagesOf(await configPromise);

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
