import assert from "node:assert/strict";
import test from "node:test";

import { Reviews } from "./review.collection";

function accessFor(user: unknown) {
  return { req: { user, }, } as never;
}

test("review persistence requires commerce scope and keeps server fields immutable", async () => {
  assert.equal(typeof Reviews.access?.create, "function");
  const create = Reviews.access!.create as (args: never) => unknown;
  assert.equal(create(accessFor({
    active: true,
    collection: "service-accounts",
    id: 1,
    scopes: ["catalog:read"],
  })), false);
  assert.equal(create(accessFor({
    active: true,
    collection: "service-accounts",
    id: 1,
    scopes: ["commerce:write"],
  })), true);

  const verifiedPurchase = Reviews.fields.find((field) => (
    "name" in field && field.name === "verifiedPurchase"
  ));
  assert.ok(verifiedPurchase && "access" in verifiedPurchase);
  assert.equal(await verifiedPurchase.access?.create?.(accessFor({
    collection: "staff",
    id: 2,
    role: "admin",
    status: "active",
  })), false);
  assert.equal(await verifiedPurchase.access?.update?.(accessFor({
    collection: "staff",
    id: 2,
    role: "admin",
    status: "active",
  })), false);
});
