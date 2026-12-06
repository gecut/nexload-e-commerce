import assert from "node:assert/strict";
import { access, glob } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

import packageJson from "../../../package.json" with { type: "json" };

const packageRoot = fileURLToPath(new URL("../../../", import.meta.url));

async function fileExists (path: string): Promise<boolean> {
  try {
    await access(path);

    return true;
  } catch {
    return false;
  }
}

async function hasMatch (pattern: string): Promise<boolean> {
  for await (const match of glob(pattern, { cwd: packageRoot, })) {
    void match;

    return true;
  }

  return false;
}

test("every exports target resolves to a file", async () => {
  const entries = Object.entries(packageJson.exports);

  assert.ok(entries.length > 0, "package.json must declare exports");

  for (const [
    specifier,
    target
  ] of entries) {
    const relative = target.replace(/^\.\//u, "");
    const resolves = relative.includes("*")
      ? await hasMatch(relative)
      : await fileExists(`${packageRoot}${relative}`);

    assert.ok(resolves, `exports "${specifier}" -> ${relative} resolves to no file`);
  }
});
