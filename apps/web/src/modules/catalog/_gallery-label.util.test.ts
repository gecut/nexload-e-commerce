import assert from "node:assert/strict";
import test from "node:test";

import { galleryImageLabel } from "./_gallery-label.util";

test("the label names the position with Persian digits", () => {
  assert.equal(galleryImageLabel(0, 5), "نمایش تصویر ۱ از ۵");
  assert.equal(galleryImageLabel(11, 12), "نمایش تصویر ۱۲ از ۱۲");
});
