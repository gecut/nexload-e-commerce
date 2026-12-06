import assert from "node:assert/strict";
import test from "node:test";

import { legalPagePath } from "./legal-page-path.util";

test("each legal page key maps to its storefront path", () => {
  assert.deepEqual(
    [legalPagePath("terms"), legalPagePath("privacy"), legalPagePath("returns")],
    ["/terms", "/privacy", "/returns"],
  );
});
