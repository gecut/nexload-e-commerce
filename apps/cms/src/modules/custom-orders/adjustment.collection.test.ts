import assert from "node:assert/strict";
import test from "node:test";

import { CustomOrderAdjustments } from "./adjustment.collection";

const adminUser = {
  collection: "staff",
  id: 1,
  role: "admin",
  status: "active",
};

test("adjustment update access returns false for admin", async () => {
  const canUpdate = await CustomOrderAdjustments.access?.update?.({
    req: { user: adminUser } as never,
  });

  assert.equal(canUpdate, false);
});

test("adjustment delete access returns false for admin", async () => {
  const canDelete = await CustomOrderAdjustments.access?.delete?.({
    req: { user: adminUser } as never,
  });

  assert.equal(canDelete, false);
});

test("adjustment create access returns true for admin", async () => {
  const canCreate = await CustomOrderAdjustments.access?.create?.({
    req: { user: adminUser } as never,
  });

  assert.equal(canCreate, true);
});
