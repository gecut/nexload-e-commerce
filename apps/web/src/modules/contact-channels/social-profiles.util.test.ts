import assert from "node:assert/strict";
import test from "node:test";

import type { ContactChannel } from "./contact-channel.types";

import { socialProfileUrls } from "./social-profiles.util";

const make = (
  kind: ContactChannel["kind"],
  placements: ContactChannel["placements"],
  href = `https://example.test/${kind}`,
): ContactChannel => ({
  bannerText: null,
  handle: kind,
  href,
  kind,
  label: kind,
  placements,
});

test("only social channels with a placement are listed", () => {
  assert.deepEqual(
    socialProfileUrls([
      make("phone", ["footer"], "tel:+989121234567"),
      make("email", ["footer"], "mailto:a@b.test"),
      make("instagram", ["footer"], "https://instagram.com/h"),
      make("telegram", [], "https://t.me/h"),
    ]),
    ["https://instagram.com/h"],
  );
});

test("order is kept and duplicate urls are removed", () => {
  assert.deepEqual(
    socialProfileUrls([
      make("telegram", ["fab"], "https://t.me/h"),
      make("instagram", ["footer"], "https://instagram.com/h"),
      make("bale", ["banner"], "https://t.me/h"),
    ]),
    ["https://t.me/h", "https://instagram.com/h"],
  );
});
