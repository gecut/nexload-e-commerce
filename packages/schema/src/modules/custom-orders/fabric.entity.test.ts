import assert from "node:assert/strict";
import test from "node:test";

import { fabricEntity } from "./fabric.entity";

const colorsSchema = fabricEntity.schema(({ fields }) => fields.colors);

const refusalsOf = (hex: string) => {
  const result = colorsSchema.safeParse([{ available: true, code: "black", hex, title: "مشکی" }]);

  return result.success ? [] : result.error.issues.map(({ message }) => message);
};

test("a colour code of another form is refused with one sentence that shows the right form", () => {
  for (const hex of ["1A1A1A", "#FFF", "#1A1A1A1A", "#GGGGGG", "black"]) {
    const refusals = refusalsOf(hex);

    assert.equal(refusals.length, 1, hex);
    assert.match(refusals[0] ?? "", /^کد نمایش رنگ یک # و شش حرف یا عدد انگلیسی دارد/u, hex);
  }
});

test("a colour code of six digits after the sign is accepted in both cases", () => {
  assert.deepEqual(refusalsOf("#1A1A1A"), []);
  assert.deepEqual(refusalsOf("#1a1a1a"), []);
});
