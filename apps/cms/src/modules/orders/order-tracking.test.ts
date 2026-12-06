import assert from "node:assert/strict";
import test from "node:test";

import { trackingUrl } from "./order-tracking";

test("a tracking link encodes the code", () => {
  assert.equal(trackingUrl("https://tracking.post.ir/?id={code}", "12 34"), "https://tracking.post.ir/?id=12%2034");
  assert.equal(trackingUrl(null, "1"), null);
  assert.equal(trackingUrl("https://x/{code}", null), null);
});
