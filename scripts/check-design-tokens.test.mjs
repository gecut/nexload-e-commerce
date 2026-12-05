import assert from "node:assert/strict";
import { test } from "node:test";

import { scanSource } from "./check-design-tokens.mjs";

const rulesOf = (path, source) =>
  scanSource(path, source).map((violation) => violation.rule);

test("an arbitrary text size counts once and a data-[…] state selector passes", () => {
  assert.deepEqual(
    rulesOf(
      "src/modules/cart/x.tsx",
      'className="text-[11px] data-[selected=true]:bg-accent"',
    ),
    ["arbitrary-size"],
  );
});

test("an arbitrary shadow is reported", () => {
  assert.deepEqual(
    rulesOf(
      "src/modules/cart/x.tsx",
      'className="shadow-[0_12px_40px_rgb(0_0_0)]"',
    ),
    ["arbitrary-shadow"],
  );
});

test("z-50 is a layer violation and z-10 is local stacking", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="z-50"'), [
    "layer",
  ]);
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="z-10"'), []);
});

test("text colour opacity is reported and background opacity passes", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="text-foreground/60"'),
    ["text-opacity"],
  );
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="bg-foreground/5"'),
    [],
  );
});

test("font-black is a font-weight violation", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="font-black"'),
    ["font-weight"],
  );
});

test("pl-4 is physical and ps-4 is logical", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", 'className="pl-4 ps-4"'), [
    "physical-direction",
  ]);
});

test("rounded-lg and border-lime-500 are not physical", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", 'className="rounded-lg border-lime-500"'),
    [],
  );
});

test("a native button is reported outside shared/ui only", () => {
  assert.deepEqual(
    rulesOf("src/modules/cart/x.tsx", '<button type="button">'),
    ["native-control"],
  );
  assert.deepEqual(
    rulesOf("src/shared/ui/x.tsx", '<button type="button">'),
    [],
  );
});

test("a raw icon in JSX text is reported", () => {
  assert.deepEqual(rulesOf("src/modules/cart/x.tsx", "<span>✓</span>"), [
    "raw-icon",
  ]);
});

test("each violation carries its 1-based line and the matched text", () => {
  assert.deepEqual(
    scanSource(
      "src/modules/cart/x.tsx",
      '<div>\n  <p className="font-bold">\n',
    ),
    [{ line: 2, rule: "font-weight", text: "font-bold" }],
  );
});
