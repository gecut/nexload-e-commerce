import assert from "node:assert/strict";
import test from "node:test";

import { splitCells, splitOverBy, withAutoLastCell } from "./_split.util";
import { emptyDraft, type WizardDraft } from "./_wizard-state.util";

const S = 1;
const M = 2;

function draftOf(partial: Partial<WizardDraft>): WizardDraft {
  return { ...emptyDraft, fabricId: 2, modelId: 1, ...partial };
}

test("one colour and one size put the whole total in the only cell", () => {
  const next = withAutoLastCell(draftOf({ colors: [{ code: "black", sizes: {} }], sizeIds: [M], totalQuantity: 150 }));

  assert.deepEqual(next.colors, [{ code: "black", sizes: { [M]: 150 } }]);
});

test("the cells are the chosen colours in order, each with every chosen size", () => {
  const draft = draftOf({
    colors: [{ code: "black", sizes: {} }, { code: "white", sizes: {} }],
    sizeIds: [S, M],
  });

  assert.deepEqual(splitCells(draft), [
    { code: "black", sizeId: S },
    { code: "black", sizeId: M },
    { code: "white", sizeId: S },
    { code: "white", sizeId: M },
  ]);
});

const twoByTwo = draftOf({
  colors: [
    { code: "black", sizes: { [S]: 40, [M]: 50 } },
    { code: "white", sizes: { [S]: 20 } },
  ],
  sizeIds: [S, M],
  totalQuantity: 150,
});

test("the last cell takes the rest", () => {
  const next = withAutoLastCell(twoByTwo);

  assert.deepEqual(next.colors, [
    { code: "black", sizes: { [S]: 40, [M]: 50 } },
    { code: "white", sizes: { [S]: 20, [M]: 40 } },
  ]);
  assert.equal(splitOverBy(next), 0);
});

test("typed cells over the total leave the last cell at zero", () => {
  const next = withAutoLastCell(draftOf({
    colors: [{ code: "black", sizes: { [S]: 100, [M]: 80 } }, { code: "white", sizes: { [S]: 0 } }],
    sizeIds: [S, M],
    totalQuantity: 150,
  }));

  assert.equal(next.colors[1]?.sizes[M], 0);
  assert.equal(splitOverBy(next), 30);
});

test("lowering the total below the typed cells makes the split over", () => {
  const next = withAutoLastCell({ ...withAutoLastCell(twoByTwo), totalQuantity: 100 });

  assert.equal(next.colors[1]?.sizes[M], 0);
  assert.equal(splitOverBy(next), 10);
});

test("removing a size returns its hats to the last cell", () => {
  const next = withAutoLastCell({ ...withAutoLastCell(twoByTwo), sizeIds: [M] });

  assert.deepEqual(next.colors, [
    { code: "black", sizes: { [M]: 50 } },
    { code: "white", sizes: { [M]: 100 } },
  ]);
});

test("removing a colour returns its hats to the last cell", () => {
  const full = withAutoLastCell(twoByTwo);
  const next = withAutoLastCell({ ...full, colors: full.colors.filter((color) => color.code !== "white") });

  assert.deepEqual(next.colors, [{ code: "black", sizes: { [S]: 40, [M]: 110 } }]);
});

test("adding a colour keeps typed cells and gives the new last cell the rest", () => {
  const full = withAutoLastCell(twoByTwo);
  const next = withAutoLastCell({ ...full, colors: [...full.colors, { code: "navy", sizes: {} }] });

  assert.deepEqual(next.colors, [
    { code: "black", sizes: { [S]: 40, [M]: 50 } },
    { code: "white", sizes: { [S]: 20, [M]: 40 } },
    { code: "navy", sizes: { [S]: 0, [M]: 0 } },
  ]);
});

test("with no colour or no size the draft keeps no cells", () => {
  assert.deepEqual(splitCells(draftOf({ colors: [{ code: "black", sizes: { [S]: 9 } }], sizeIds: [] })), []);
  assert.deepEqual(withAutoLastCell(draftOf({ colors: [{ code: "black", sizes: { [S]: 9 } }], sizeIds: [] })).colors, [
    { code: "black", sizes: {} },
  ]);
});
