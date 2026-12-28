import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/** Imports the env module in a fresh process, since it parses `process.env` once at import. */
function loadEnv(variables: Record<string, string | undefined>) {
  return spawnSync(process.execPath, ["-e", "process.stdout.write((await import('./env.constants.ts')).cmsEnv.siteUrl)"], {
    cwd: dirname(fileURLToPath(import.meta.url)),
    encoding: "utf8",
    env: {
      ...process.env,
      NEXLOAD_SEAL_PUBLIC_KEY: "test-key",
      NEXT_PHASE: undefined,
      NODE_ENV: "test",
      SITE_URL: undefined,
      ...variables,
    },
  });
}

const secret = "a-test-value-of-more-than-32-characters";

/** Production with every secret set, so that only the address can fail. */
const production = {
  CUSTOMER_ASSERTION_SECRET: secret,
  NODE_ENV: "production",
  PAYLOAD_SECRET: secret,
  PAYMENT_SERVICE_TOKEN: secret,
  SMS_SERVICE_TOKEN: secret,
  WEB_REVALIDATION_SECRET: secret,
};

test("an empty MEILISEARCH_URL parses: search is disabled", () => {
  assert.equal(loadEnv({ MEILISEARCH_URL: "", }).status, 0);
});

test("a valid MEILISEARCH_URL parses", () => {
  assert.equal(loadEnv({ MEILISEARCH_URL: "http://meilisearch:7700", }).status, 0);
});

test("a malformed MEILISEARCH_URL fails at env parse and names the variable", () => {
  const result = loadEnv({ MEILISEARCH_URL: "meilisearch:7700", });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MEILISEARCH_URL/);
});

test("SITE_URL falls back to the local storefront in development and during the build", () => {
  assert.equal(loadEnv({}).stdout, "http://localhost:3000");
  assert.equal(loadEnv({ NEXT_PHASE: "phase-production-build", NODE_ENV: "production", }).stdout, "http://localhost:3000");
});

test("production needs a SITE_URL that a browser opens safely, and names the variable", () => {
  for (const address of [{}, { SITE_URL: "http://web:3000", }, { SITE_URL: "https://shop.example.ir/fa", }]) {
    const result = loadEnv({ ...production, ...address, });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SITE_URL/u);
    assert.doesNotMatch(result.stderr, /_SECRET|_TOKEN/u);
  }
  assert.equal(loadEnv({ ...production, SITE_URL: "https://shop.example.ir", }).stdout, "https://shop.example.ir");
  // A production build that runs on the own machine.
  assert.equal(loadEnv({ ...production, SITE_URL: "http://localhost:3000", }).stdout, "http://localhost:3000");
});
