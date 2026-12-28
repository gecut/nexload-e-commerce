import assert from "node:assert/strict";
import test from "node:test";

import { demoPassword } from "./staff";

test("the demo logins take their password from the environment and never from the code", () => {
  assert.equal(demoPassword({ CMS_SEED_ADMIN_PASSWORD: " long-enough ", }), "long-enough");
  assert.throws(() => demoPassword({}), /CMS_SEED_ADMIN_PASSWORD/u);
  assert.throws(() => demoPassword({ CMS_SEED_ADMIN_PASSWORD: "short", }), /at least 8/u);
});
