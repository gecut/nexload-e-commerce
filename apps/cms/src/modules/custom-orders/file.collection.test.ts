import assert from "node:assert/strict";
import test from "node:test";

import { CustomOrderFiles } from "./file.collection";

const customerUser = {
  collection: "customers",
  id: 42,
  status: "active",
};

test("custom-order-files read access returns false for anonymous", async () => {
  const canRead = await CustomOrderFiles.access?.read?.({
    req: { user: null } as never,
  });

  assert.equal(canRead, false);
});

test("custom-order-files read access returns false for customer", async () => {
  const canRead = await CustomOrderFiles.access?.read?.({
    req: { user: customerUser } as never,
  });

  assert.equal(canRead, false);
});
