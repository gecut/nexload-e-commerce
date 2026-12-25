import assert from "node:assert/strict";
import test from "node:test";

import configPromise, { commerceCollections, commerceGlobals } from "../src/payload.config";
import { textsNotOwned } from "./panel-texts";

test("every shop screen owns its texts", async () => {
  const config = await configPromise;

  assert.deepEqual(
    textsNotOwned([...commerceCollections, ...commerceGlobals], [...config.collections, ...config.globals]),
    [],
  );
});
