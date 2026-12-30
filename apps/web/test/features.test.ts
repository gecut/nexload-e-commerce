import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const modules = path.join(import.meta.dirname, "../src/modules");
const shared = path.join(import.meta.dirname, "../src/shared/lib");
const files = readdirSync(modules, { recursive: true, encoding: "utf8" });
const features = files.filter((file) => /\.feature\.client\.tsx?$/u.test(file));

test("a feature holds no JSX, so it cannot hold a look", () => {
  assert.deepEqual(features.filter((file) => file.endsWith(".tsx")), []);
});

test("every feature has a test that runs it, because a shop with a new look trusts it", () => {
  assert.ok(features.length > 0);
  // A file with `_` is a part of a feature of its module, and the test of that feature runs it.
  const untested = features.filter((file) => !path.basename(file).startsWith("_"))
    .filter((file) => !existsSync(path.join(modules, file.replace(/\.ts$/u, ".test.ts"))));

  assert.deepEqual(untested, []);
});

test("class names stand in files of the look, or a new look would have to change the functionality", () => {
  // Constants of the look end with `-look`.
  const functionality = files.filter((file) => /\.(?:feature|service|adapter|schema|util|constants|types|provider)(?:\.client|\.server)?\.tsx?$/u.test(file))
    .filter((file) => !/-look\.constants\.ts$/u.test(file))
    .map((file) => path.join(modules, file));
  const sharedLib = readdirSync(shared, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/u.test(file) && !/\.test\.tsx?$/u.test(file))
    .map((file) => path.join(shared, file));
  const styled = [...functionality, ...sharedLib].filter((file) => /class(?:Name|Names)\b/iu.test(readFileSync(file, "utf8")));

  assert.ok(functionality.length > 0 && sharedLib.length > 0);
  assert.deepEqual(styled, []);
});

test("the look loads only parts of the look later, because ESLint does not see an import() that brings a call", () => {
  const late = files.filter((file) => /\.(?:page|comp|layout|skeleton|hook)(?:\.client)?\.tsx?$/u.test(file))
    .flatMap((file) => [...readFileSync(path.join(modules, file), "utf8").matchAll(/\bimport\(\s*["']([^"']+)["']/gu)].map((found) => found[1] ?? ""));

  assert.ok(late.length > 0);
  assert.deepEqual(late.filter((source) => !/^\.\/.*\.(?:page|comp)\.client$/u.test(source)), []);
});
