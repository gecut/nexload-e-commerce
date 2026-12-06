import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import type { CustomOrderFormState } from "./_form.types";

import { CustomOrderPreview } from "./_preview.comp.client";

const form: CustomOrderFormState = {
  business: "",
  color: "navy",
  fullName: "",
  logoFile: null,
  logoName: "",
  logoOffset: 0,
  logoScale: 0.6,
  logoUrl: null,
  logoY: 0,
  material: "کتان سبک",
  model: "classic",
  notes: "",
  phone: "",
  placement: "front",
  quantity: 50,
  template: null,
};

const markup = renderToStaticMarkup(
  <CustomOrderPreview color="#27327d" form={form} model="کلاه کپ کلاسیک" placement="مرکز پیشانی" />,
);

test("the sticky preview uses the shared aside offset", () => {
  assert.match(markup, /lg:top-28/);
  assert.doesNotMatch(markup, /lg:top-48/);
});

test("the sticky preview caps its height and scrolls inside as a named region", () => {
  assert.match(markup, /sticky-aside-max-height/);
  assert.match(markup, /lg:overflow-y-auto/);
  assert.match(markup, /role="region"/);
  assert.match(markup, /aria-label="پیش‌نمایش طرح"/);
});

test("below lg the preview does not scroll, so it is not a tab stop", () => {
  assert.doesNotMatch(markup, /tabindex=/);
});
