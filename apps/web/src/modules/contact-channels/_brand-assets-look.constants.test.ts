import assert from "node:assert/strict";
import test from "node:test";

import { brandAssets } from "./_brand-assets-look.constants";

test("only Bale and Rubika carry supplied lettering; the rest fall back to the Persian name", () => {
  const lettered = Object.entries(brandAssets)
    .filter(([, asset]) => asset.wordmark.type === "artwork")
    .map(([kind]) => kind);

  assert.deepEqual(lettered, ["bale", "rubika"]);
  assert.deepEqual(brandAssets.eitaa.wordmark, { text: "ایتا", type: "label" });
  assert.deepEqual(brandAssets.soroush.wordmark, { text: "سروش", type: "label" });
});

test("every brand and every per-layer override is a six-digit hex colour", () => {
  for (const asset of Object.values(brandAssets)) {
    assert.match(asset.color, /^#[0-9A-F]{6}$/u);
    for (const { color } of asset.glyph.layers) if (color) assert.match(color, /^#[0-9A-F]{6}$/u);
  }
});

test("Rubika keeps one colour per facet, as in the coloured file", () => {
  const facets = brandAssets.rubika.glyph.layers;

  assert.equal(facets.length, 20);
  assert.ok(facets.every((facet) => facet.color));
});

test("no artwork hard-codes a colour: tones are opacities in (0, 1]", () => {
  for (const asset of Object.values(brandAssets)) {
    const artworks = asset.wordmark.type === "artwork" ? [asset.glyph, asset.wordmark.artwork] : [asset.glyph];

    for (const { layers } of artworks)
      for (const { d, opacity = 1 } of layers) {
        assert.doesNotMatch(d, /fill|#|black|white/u);
        assert.ok(opacity > 0 && opacity <= 1, `opacity ${opacity}`);
      }
  }
});
