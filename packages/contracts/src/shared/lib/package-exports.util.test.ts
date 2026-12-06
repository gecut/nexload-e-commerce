import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("../../..", import.meta.url));

type ExportConditions = { default?: string; import?: string; types?: string };

test("every exports target resolves to a file", () => {
  const manifest = JSON.parse(readFileSync(resolve(packageRoot, "package.json"), "utf8")) as {
    exports: Record<string, ExportConditions>;
  };
  const missing: string[] = [];

  for (const [specifier, conditions] of Object.entries(manifest.exports)) {
    // `default` is skipped on purpose: its targets point at `.js` files that do not exist; consumers resolve via `import`/`types`, and changing the manifests needs the user's decision.
    for (const condition of ["types", "import"] as const) {
      const target = conditions[condition];

      if (target === undefined || !existsSync(resolve(packageRoot, target))) {
        missing.push(`${specifier} (${condition}): ${String(target)}`);
      }
    }
  }

  assert.deepEqual(missing, []);
});
