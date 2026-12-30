import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { useWishlistHeart } from "./wishlist-heart.hook.client";

const member = "nexload_sid_set=1";

test("a guest is asked to sign in, and the press then adds the product", async () => {
  let isMember = false;
  const page = await runFeature(() => useWishlistHeart(31), {
    answers: {
      "GET /auth/me": () => (isMember ? { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false } : refusal(401, "UNAUTHORIZED", "وارد شوید.")),
      "GET /wishlist": [],
      "PUT /wishlist/31": () => (isMember ? { productIds: [31] } : refusal(401, "UNAUTHORIZED", "وارد شوید.")),
    },
  });

  await page.act(({ press }) => press());
  assert.deepEqual(page.gates.map(({ reason }) => reason), ["wishlist"]);
  assert.equal(page.now.isWished, false);
  isMember = true;
  document.cookie = member;
  await page.act(() => page.gates[0]?.onSignedIn());

  assert.equal(page.now.isWished, true);
  assert.equal(page.now.notice?.tone, "info");
  assert.equal(page.now.isPending, false);
  await page.close();
});
