import assert from "node:assert/strict";
import test from "node:test";

import { bannerPhotoUrl } from "./_banner-photo.util";

const photo = { largeUrl: "/media/large.webp", url: "/media/original.webp" };

test("a phone loads the large copy, a wide desktop the original", () => {
  assert.equal(bannerPhotoUrl(photo, 640), "/media/large.webp");
  assert.equal(bannerPhotoUrl(photo, 1280), "/media/large.webp");
  assert.equal(bannerPhotoUrl(photo, 1920), "/media/original.webp");
});

test("a photo without a large copy is served as it is", () => {
  assert.equal(bannerPhotoUrl({ url: "/media/original.webp" }, 640), "/media/original.webp");
});
