import type { Payload } from "payload";

import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { assertTestDatabase, startIntegrationPayload } from "./integration";

const FAKE_TEST_DB = "postgres://fake:fake@fake-host.invalid:5432/FAKE_TEST_DB";
const FAKE_REAL_DB = "postgres://fake:fake@fake-host.invalid:5432/FAKE_REAL_DB";
const originalDatabaseUrl = process.env.DATABASE_URL;

afterEach(() => {
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

function fakeModules(configuredDatabaseUrl: string, calls: string[]) {
  const payload = {
    db: {
      migrate: async () => {
        calls.push("migrate");
      },
    },
  } as unknown as Payload;

  return async () => ({
    config: {} as never,
    configuredDatabaseUrl,
    getPayload: async () => {
      calls.push("getPayload");

      return payload;
    },
  });
}

test("the harness refuses a config that kept another database, before any connect or migrate", async () => {
  const calls: string[] = [];

  await assert.rejects(
    startIntegrationPayload(FAKE_TEST_DB, fakeModules(FAKE_REAL_DB, calls)),
    /does not use TEST_DATABASE_URL/,
  );
  assert.deepEqual(calls, []);
});

test("the refusal message never contains a database URL", () => {
  assert.throws(
    () => assertTestDatabase(FAKE_REAL_DB, FAKE_TEST_DB),
    (error: Error) => !error.message.includes("FAKE_REAL_DB") && !error.message.includes("FAKE_TEST_DB"),
  );
});

test("the harness connects and migrates when the config uses the test database", async () => {
  const calls: string[] = [];

  await startIntegrationPayload(FAKE_TEST_DB, fakeModules(FAKE_TEST_DB, calls));
  assert.deepEqual(calls, ["getPayload", "migrate"]);
  assert.equal(process.env.DATABASE_URL, FAKE_TEST_DB);
});
