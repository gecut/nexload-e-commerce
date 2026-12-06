import assert from "node:assert/strict";
import { test } from "node:test";

import { isDoorFile, listSourceFiles } from "./check-doctrine-names.mjs";

test("server.ts directly under a module folder is a door file", () => {
  assert.equal(isDoorFile("apps/web/src/modules/catalog/server.ts"), true);
});

test("client.ts directly under shared/lib is a door file", () => {
  assert.equal(isDoorFile("apps/web/src/shared/lib/client.ts"), true);
});

test("a door name one folder deeper is not a door file", () => {
  assert.equal(isDoorFile("apps/web/src/modules/catalog/_x/server.ts"), false);
});

test("a door-like name with a role is not a door file", () => {
  assert.equal(
    isDoorFile("apps/web/src/modules/catalog/server.util.ts"),
    false,
  );
});

test("a door name outside module, ui and lib folders is not a door file", () => {
  assert.equal(isDoorFile("apps/web/src/shared/server.ts"), false);
});

test("listSourceFiles returns tracked sources and skips generated output", () => {
  const files = listSourceFiles("packages/observability");
  assert.ok(files.includes("packages/observability/src/index.ts"));
  assert.equal(
    files.some((file) => file.includes("/generated/")),
    false,
  );
  assert.equal(
    files.some((file) => file.includes("/migrations/")),
    false,
  );
});
