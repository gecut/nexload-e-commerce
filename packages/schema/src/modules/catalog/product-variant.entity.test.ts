import type { FieldAccess } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { productVariantEntity } from "./product-variant.entity";
import { productEntity } from "./product.entity";

/** The compiled field, narrowed to the kinds that store a value. */
function storedField(entity: Parameters<typeof payloadFields>[0], name: string) {
  const found = payloadFields(entity).all().find((candidate) => "name" in candidate && candidate.name === name);

  assert.ok(found && "access" in found, name);

  return found;
}

function allows(access: FieldAccess | undefined, user: unknown): unknown {
  return access?.({ req: { user, }, } as Parameters<FieldAccess>[0]);
}

test("a variant may have no sale", () => {
  for (const name of ["salePrice", "saleFrom", "saleUntil"] as const) {
    assert.equal(productVariantEntity.fields[name].schema.safeParse(null).success, true, name);
    const stored = storedField(productVariantEntity, name);

    assert.equal("required" in stored && stored.required, false, name);
  }
});

test("a sale starts and ends at a time of the day, not only on a day", () => {
  for (const name of ["saleFrom", "saleUntil"]) {
    const stored = storedField(productVariantEntity, name);

    assert.ok(stored.type === "date", name);
    assert.equal(stored.admin?.date?.pickerAppearance, "dayAndTime", name);
  }
});

// The CMS signs in only staff and service accounts. The cart and the checkout read variants as a service account.
test("an anonymous visitor cannot read a planned sale", () => {
  for (const name of ["salePrice", "saleFrom", "saleUntil"] as const) {
    const { access, } = storedField(productVariantEntity, name);

    assert.equal(allows(access?.read, null), false, name);
    assert.equal(allows(access?.read, { collection: "staff", id: 1, }), true, name);
    assert.equal(allows(access?.read, { active: true, collection: "service-accounts", id: 1, }), true, name);
  }
});

test("nobody writes the values of the jobs by hand", () => {
  const { access: saleLive, } = storedField(productVariantEntity, "saleLive");
  const { access: salesScore, } = storedField(productEntity, "salesScore");

  for (const access of [saleLive, salesScore]) {
    assert.equal(allows(access?.create, { collection: "staff", id: 1, role: "admin", }), false);
    assert.equal(allows(access?.update, { collection: "staff", id: 1, role: "admin", }), false);
  }
});

test("an anonymous visitor cannot read how many units a product sold", () => {
  const { access, } = storedField(productEntity, "salesScore");

  assert.equal(allows(access?.read, null), false);
  assert.equal(allows(access?.read, { active: true, collection: "service-accounts", id: 1, }), true);
});
