import assert from "node:assert/strict";
import test from "node:test";

import { panelNotice, refusalAt } from "./panel-notice.util";

const blocked = "اول تغییرهای فرم را ذخیره کنید.";
const refusal = { place: "cancel", text: "لغو نشد." };

void test("nothing to say gives no notice", () => {
  assert.equal(panelNotice({ blocked: null, drawnPlaces: [], refusal: null }), null);
});

void test("a refusal stands in the first card when no block that is drawn shows it", () => {
  assert.equal(panelNotice({ blocked: null, drawnPlaces: [], refusal }), "لغو نشد.");
  assert.equal(panelNotice({ blocked: null, drawnPlaces: ["tracking"], refusal }), "لغو نشد.");
});

void test("a refusal beside its own button is not said twice", () => {
  assert.equal(panelNotice({ blocked: null, drawnPlaces: ["cancel"], refusal }), null);
  assert.equal(panelNotice({ blocked, drawnPlaces: ["cancel"], refusal }), blocked);
});

void test("unsaved changes do not hide a refusal", () => {
  assert.equal(panelNotice({ blocked, drawnPlaces: [], refusal }), `${blocked} لغو نشد.`);
});

void test("a refusal stands only at its own place", () => {
  assert.equal(refusalAt(refusal, "cancel"), "لغو نشد.");
  assert.equal(refusalAt(refusal, "main"), null);
  assert.equal(refusalAt(null, "cancel"), null);
});
