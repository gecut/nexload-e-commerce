import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { BrandsSection } from "./_brands.comp";

test("the brands section renders nothing while no partner logo is confirmed", () => {
  assert.equal(renderToStaticMarkup(<BrandsSection />), "");
});
