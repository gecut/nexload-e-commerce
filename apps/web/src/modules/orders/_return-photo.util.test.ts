import assert from "node:assert/strict";
import test from "node:test";

import { fitPhoto, photosToAdd } from "./_return-photo.util";

const photos = (count: number) =>
  Array.from({ length: count }, (_, index) => new File(["x"], `${index}.jpg`));

test("a photo within the limit keeps its size", () => {
  assert.deepEqual(fitPhoto({ height: 1_200, width: 1_600 }), {
    height: 1_200,
    width: 1_600,
  });
});

test("a larger photo shrinks to the limit and keeps its shape, whichever side is longer", () => {
  assert.deepEqual(fitPhoto({ height: 3_000, width: 4_000 }), {
    height: 1_500,
    width: 2_000,
  });
  assert.deepEqual(fitPhoto({ height: 4_000, width: 3_000 }), {
    height: 2_000,
    width: 1_500,
  });
});

test("a very narrow photo keeps at least one pixel", () => {
  assert.deepEqual(fitPhoto({ height: 1, width: 8_000 }), {
    height: 1,
    width: 2_000,
  });
});

test("photos beyond the third are left out, and the customer is told", () => {
  const some = photosToAdd(1, photos(2));

  assert.equal(some.files.length, 2);
  assert.equal(some.error, null);

  const tooMany = photosToAdd(2, photos(3));

  assert.equal(tooMany.files.length, 1);
  assert.ok(tooMany.error);
});
