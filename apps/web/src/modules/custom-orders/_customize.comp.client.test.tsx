import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { checkedRadioValues, radioInputs } from "@/shared/lib";

import type { CustomOrderFormState } from "./_form.types";

import { CustomOrderCustomize } from "./_customize.comp.client";
import { customOrderColors, customOrderDemoOptions, customOrderPlacements } from "./studio.constants";

const model = "classic";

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
  model,
  notes: "",
  phone: "",
  placement: "front",
  quantity: 50,
  template: null,
};

test("each colour and placement swatch renders one native radio input", () => {
  const html = renderToStaticMarkup(
    <CustomOrderCustomize form={form} onUpload={() => {}} set={() => {}} />,
  );
  const inputs = radioInputs(html);
  const shownColors = customOrderColors.filter((c) =>
    customOrderDemoOptions[model]?.colors.includes(c.id),
  );
  const shownPlacements = customOrderPlacements.filter((p) =>
    customOrderDemoOptions[model]?.placements.includes(p.id),
  );

  assert.ok(shownColors.length > 0 && shownPlacements.length > 0);
  assert.equal(inputs.length, shownColors.length + shownPlacements.length);
  for (const id of [
    ...shownColors.map((c) => c.id),
    ...shownPlacements.map((p) => p.id),
  ]) {
    assert.ok(
      inputs.some((input) => input.includes(`value="${id}"`)),
      `swatch ${id}`,
    );
  }
});

test("a colour swatch's radio input carries the colour name", () => {
  const html = renderToStaticMarkup(
    <CustomOrderCustomize form={form} onUpload={() => {}} set={() => {}} />,
  );
  const navy = radioInputs(html).find((input) =>
    input.includes('value="navy"'),
  );

  assert.ok(navy);
  assert.match(navy, /aria-label="سرمه‌ای"/);
});

test("the colour and placement in the form are the checked radio inputs", () => {
  const html = renderToStaticMarkup(
    <CustomOrderCustomize form={form} onUpload={() => {}} set={() => {}} />,
  );

  assert.deepEqual(checkedRadioValues(html), ["navy", "front"]);
});

test("the placement descriptions use the caption size, not the browser's smaller small", () => {
  const html = renderToStaticMarkup(
    <CustomOrderCustomize form={form} onUpload={() => {}} set={() => {}} />,
  );

  assert.doesNotMatch(html, /<small class="text-muted">/);
  assert.match(html, /<small class="text-muted type-caption">/);
});
