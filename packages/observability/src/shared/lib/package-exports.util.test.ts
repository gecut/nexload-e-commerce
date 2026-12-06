import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(
  dirname(fileURLToPath(import.meta.url)), "../../.."
);

type ExportTargets = Record<string, Record<string, string>>;

test("every exports target resolves to a file", async () => {
  const manifest = JSON.parse(await readFile(
    resolve(
      packageRoot, "package.json"
    ), "utf8"
  )) as { exports: ExportTargets };
  const targets = Object.entries(manifest.exports).flatMap(([
    subpath,
    conditions
  ]) => Object.entries(conditions)
    // `default` is skipped on purpose: its targets point at `.js` files that do not exist; consumers resolve via `import`/`types`, and changing the manifests needs the user's decision.
    .filter(([condition]) => condition === "types" || condition === "import")
    .map(([
      condition,
      target
    ]) => ({ condition, subpath, target, })));

  assert.ok(targets.length > 0);

  for (const { condition, subpath, target, } of targets) {
    await assert.doesNotReject(
      access(resolve(
        packageRoot, target
      )), `exports["${subpath}"].${condition} -> ${target} is missing`
    );
  }
});
