import assert from "node:assert/strict";
import test from "node:test";

import { readPageParam } from "./page-param.util";

test("an address without a number is the first page", () => {
  assert.equal(readPageParam(undefined), 1);
});

test("a number from two up is a page; everything else is no address of the listing", () => {
  assert.equal(readPageParam("2"), 2);
  assert.equal(readPageParam("120"), 120);
  for (const raw of ["1", "0", "-2", "2.5", "02", "abc", "999999", "__build__"]) assert.equal(readPageParam(raw), null);
});
