import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/** Imports the env module in a fresh process, since it parses `process.env` once at import. */
function loadEnv(meilisearchUrl: string) {
  return spawnSync(process.execPath, ["-e", "await import('./env.constants.ts')"], {
    cwd: dirname(fileURLToPath(import.meta.url)),
    encoding: "utf8",
    env: { ...process.env, MEILISEARCH_URL: meilisearchUrl, NEXLOAD_SEAL_PUBLIC_KEY: "test-key", NODE_ENV: "test", },
  });
}

test("an empty MEILISEARCH_URL parses: search is disabled", () => {
  assert.equal(loadEnv("").status, 0);
});

test("a valid MEILISEARCH_URL parses", () => {
  assert.equal(loadEnv("http://meilisearch:7700").status, 0);
});

test("a malformed MEILISEARCH_URL fails at env parse and names the variable", () => {
  const result = loadEnv("meilisearch:7700");

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MEILISEARCH_URL/);
});
