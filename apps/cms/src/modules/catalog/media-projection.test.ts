import assert from "node:assert/strict";
import test from "node:test";

import type { Media } from "../../generated/payload-types";

import { toMedia } from "./media-projection";

test("projects original and each generated file under the static media origin", () => {
  const media = {
    alt: "کلاه",
    filename: "کلاه شماره ۱.webp",
    height: 900,
    id: 7,
    sizes: {
      card: { filename: "card image.webp" },
      large: { filename: "large.webp" },
      thumbnail: { filename: "thumb.webp" },
    },
    url: "/api/media/file/wrong-path.webp",
    width: 900,
  } as Media;
  assert.deepEqual(toMedia(media, "https://cdn.kolahatbox.ir"), {
    alt: "کلاه",
    cardUrl: "https://cdn.kolahatbox.ir/media/card%20image.webp",
    height: 900,
    id: 7,
    largeUrl: "https://cdn.kolahatbox.ir/media/large.webp",
    thumbnailUrl: "https://cdn.kolahatbox.ir/media/thumb.webp",
    url: `https://cdn.kolahatbox.ir/media/${encodeURIComponent(String(media.filename))}`,
    width: 900,
  });
});

test("missing generated variants stay nullable", () => {
  const projected = toMedia({ alt: "تصویر", filename: "one.webp", id: 1 } as Media, "https://cdn.kolahatbox.ir");
  assert.equal(projected?.cardUrl, null);
  assert.equal(projected.largeUrl, null);
  assert.equal(projected.thumbnailUrl, null);
  assert.equal(toMedia(null), null);
});
