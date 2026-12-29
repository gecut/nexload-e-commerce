import assert from "node:assert/strict";
import test from "node:test";

import { visitorHint } from "./visitor-hint.util";

test("a visitor without cookies has neither a session nor a cart to load", () => {
  assert.deepEqual(visitorHint(""), { cart: false, session: false });
  assert.deepEqual(visitorHint("theme=x; nexload_gid_settings=1"), { cart: false, session: false });
});

test("a guest has a cart and no session", () => {
  assert.deepEqual(visitorHint("theme=x; nexload_gid_set=1"), { cart: true, session: false });
});

test("a member has both", () => {
  assert.deepEqual(visitorHint("nexload_sid_set=1"), { cart: true, session: true });
});

test("a companion that ended counts as absent", () => {
  assert.deepEqual(visitorHint("nexload_sid_set=; nexload_gid_set="), { cart: false, session: false });
});
