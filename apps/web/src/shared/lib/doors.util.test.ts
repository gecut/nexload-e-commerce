import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const sharedDoors = ["shared/lib/index.ts", "shared/lib/client.ts", "shared/ui/index.ts"];

function moduleDoors(): string[] {
  return readdirSync(path.join(srcRoot, "modules"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [`modules/${entry.name}/index.ts`, `modules/${entry.name}/client.ts`])
    .filter((door) => existsSync(path.join(srcRoot, door)));
}

// Only project specifiers count: relative paths and the `@/` alias, never a package such as `next/server`.
function projectSpecifiers(source: string): string[] {
  return [...source.matchAll(/\bfrom\s+"([^"]+)"/g)]
    .map((match) => match[1] ?? "")
    .filter((specifier) => specifier.startsWith(".") || specifier.startsWith("@/"));
}

function pointsAtServer(specifier: string): boolean {
  const last = specifier.split("/").pop() ?? "";

  return last.endsWith(".server") || last === "server";
}

test("universal and client doors never re-export a server file", () => {
  for (const door of sharedDoors) {
    assert.ok(existsSync(path.join(srcRoot, door)), `${door} must exist`);
  }

  const leaks = [...sharedDoors, ...moduleDoors()].flatMap((door) =>
    projectSpecifiers(readFileSync(path.join(srcRoot, door), "utf8"))
      .filter(pointsAtServer)
      .map((specifier) => `${door} -> ${specifier}`),
  );

  assert.deepEqual(leaks, []);
});
