import assert from "node:assert/strict";
import test from "node:test";

import { asksForSignIn } from "./_sign-in-message.util";

test("a visitor whose session ended is asked to sign in, and any other failure is told as it is", () => {
  assert.equal(asksForSignIn("ابتدا وارد شوید."), true);
  assert.equal(asksForSignIn("برای دیدن این بخش وارد حساب خود شوید."), true);
  assert.equal(asksForSignIn("ارتباط با سرویس فروشگاه برقرار نشد."), false);
});
