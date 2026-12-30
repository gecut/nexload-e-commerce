import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  isDoorFile,
  isFeatureFile,
  listSourceFiles,
  parseDoctrineOutput,
} from "./check-doctrine-names.mjs";

test("server.ts directly under a module folder is a door file", () => {
  assert.equal(isDoorFile("apps/web/src/modules/catalog/server.ts"), true);
});

test("client.ts directly under shared/lib is a door file", () => {
  assert.equal(isDoorFile("apps/web/src/shared/lib/client.ts"), true);
});

test("features.ts of a module is a door file, and one of shared code is not", () => {
  assert.equal(isDoorFile("apps/web/src/modules/carts/features.ts"), true);
  assert.equal(isDoorFile("apps/web/src/shared/lib/features.ts"), false);
});

test("the role feature belongs to the modules of the storefront and never holds JSX", () => {
  assert.equal(isFeatureFile("apps/web/src/modules/orders/detail.feature.client.ts"), true);
  assert.equal(isFeatureFile("apps/web/src/modules/orders/detail.feature.client.test.ts"), true);
  assert.equal(isFeatureFile("apps/web/src/modules/orders/detail.feature.client.tsx"), false);
  assert.equal(isFeatureFile("apps/api/src/modules/orders/detail.feature.client.ts"), false);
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

test("a --report run through a symlinked path still prints the report", () => {
  const directory = mkdtempSync(join(tmpdir(), "doctrine-names-"));
  try {
    const link = join(directory, "script.mjs");
    symlinkSync(
      fileURLToPath(new URL("./check-doctrine-names.mjs", import.meta.url)),
      link,
    );
    const result = spawnSync("node", [link, "--report"], { encoding: "utf8" });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /^apps\/api files=\d+ bad_files=\d+$/mu);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("exit 1 without an attributable finding line throws", () => {
  assert.throws(
    () => parseDoctrineOutput(["a.ts"], "", 1),
    /without a finding/u,
  );
});

test("a finding line for no checked file throws", () => {
  assert.throws(
    () => parseDoctrineOutput(["a.ts"], "b.ts: [ST-06] bad\n", 1),
    /unattributable/u,
  );
});

test("a finding on a door file alone is dropped without throwing", () => {
  const door = "apps/web/src/modules/catalog/server.ts";
  assert.deepEqual(
    parseDoctrineOutput([door], `${door}: [ST-06] bad\n`, 1),
    [],
  );
});

test("a finding on a regular file is kept", () => {
  const line = "a.ts: [ST-06] bad";
  assert.deepEqual(parseDoctrineOutput(["a.ts"], `${line}\n`, 1), [line]);
});
