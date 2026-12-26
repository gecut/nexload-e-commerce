import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "").trim();

// The first mention of a layer sets its place. `next dev` puts custom.css before the styles of Payload, `next build` after them.
test("the theme names the order of the layers before its first rule, whatever comes first in the page", () => {
  assert.match(read("app/(payload)/custom.css"), /^@import "..\/..\/admin\/theme\/layers\.css";\n/u);
  assert.equal(read("admin/theme/layers.css"), "@layer payload-default, payload;");
});
