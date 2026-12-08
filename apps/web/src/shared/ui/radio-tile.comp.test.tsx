import assert from "node:assert/strict";
import test from "node:test";

import { RadioGroup } from "@heroui/react";
import { renderToStaticMarkup } from "react-dom/server";

import { RadioTile } from "./radio-tile.comp";

test("the keyboard focus ring sets a solid outline style, so the base outline-none does not hide it", () => {
  const html = renderToStaticMarkup(
    <RadioGroup aria-label="جایگاه لوگو" defaultValue="front">
      <RadioTile value="front">روبه‌رو</RadioTile>
    </RadioGroup>,
  );
  const tile =
    html.match(/<label [^>]*data-slot="radio-content"[^>]*>/)?.[0] ?? "";

  assert.match(tile, /class="[^"]*\boutline-none\b/);
  assert.match(tile, /class="[^"]*data-\[focus-visible=true\]:outline-solid/);
  assert.match(tile, /class="[^"]*data-\[focus-visible=true\]:outline-2/);
});

test("the tile fills its column-flex radio wrapper, so tiles in one grid row share a height", () => {
  const html = renderToStaticMarkup(
    <RadioGroup aria-label="نشانی تحویل" defaultValue="a">
      <RadioTile className="block p-4" radius="card" value="a">
        نشانی
      </RadioTile>
    </RadioGroup>,
  );
  const tile =
    html.match(/<label [^>]*data-slot="radio-content"[^>]*>/)?.[0] ?? "";

  assert.match(tile, /class="[^"]*\bflex-1\b/);
});

test("the default tile is flat: a soft fill with no edge line, and selection is a soft accent fill", () => {
  const html = renderToStaticMarkup(
    <RadioGroup aria-label="جایگاه لوگو" defaultValue="front">
      <RadioTile value="front">روبه‌رو</RadioTile>
    </RadioGroup>,
  );
  const tile =
    html.match(/<label [^>]*data-slot="radio-content"[^>]*>/)?.[0] ?? "";

  assert.doesNotMatch(tile, /class="[^"]*(?<![\w:-])border(?![\w-])/);
  assert.match(tile, /class="[^"]*\bbg-surface-secondary\b/);
  assert.match(tile, /class="[^"]*data-\[selected=true\]:bg-accent\/10/);
  assert.match(tile, /class="[^"]*data-\[selected=true\]:text-accent\b/);
});
