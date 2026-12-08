import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { brandAssets } from "./site.constants";

const publicRoot = fileURLToPath(new URL("../../../public", import.meta.url));

test("every brand asset is served from public/", () => {
  for (const [name, path] of Object.entries(brandAssets)) {
    assert.ok(existsSync(`${publicRoot}${path}`), `${name} is missing at public${path}`);
  }
});

// Search engines ignore an organization logo below 112px on either side.
test("the structured-data logo is a large enough bitmap", async () => {
  const { height, width } = await sharp(`${publicRoot}${brandAssets.organizationLogo}`).metadata();

  assert.ok(width >= 112 && height >= 112, `the logo is ${width}×${height}`);
});
