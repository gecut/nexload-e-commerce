import assert from "node:assert/strict";
import test from "node:test";

const originalFetch = globalThis.fetch;
const calls: string[] = [];

globalThis.fetch = (async (input) => {
  calls.push(input instanceof Request ? input.url : input.toString());
  return new Response(
    null, { status: 200, }
  );
}) as typeof fetch;

test.after(() => {
  globalThis.fetch = originalFetch;
});

test(
  "liveness has no dependency checks", async () => {
    const { default: healthCheck, } = await import("./healthcheck.ts");
    calls.length = 0;

    const report = await healthCheck.run("liveness");

    assert.equal(
      report.status, "ok"
    );
    assert.deepEqual(
      report.checks.map((check) => check.name), ["shutdown"]
    );
    assert.equal(
      calls.length, 0
    );
  }
);

test(
  "readiness checks CMS and shutdown only", async () => {
    const { default: healthCheck, } = await import("./healthcheck.ts");
    calls.length = 0;

    const report = await healthCheck.run("readiness");

    assert.equal(
      report.status, "ok"
    );
    assert.deepEqual(
      report.checks.map((check) => check.name), [
        "cms.readiness",
        "shutdown"
      ]
    );
    assert.deepEqual(
      calls, ["http://localhost:3001/api/health/readyz"]
    );
  }
);

test(
  "diagnostics contains runtime checks without public provider disclosure", async () => {
    const { default: healthCheck, } = await import("./healthcheck.ts");

    const report = await healthCheck.run("diagnostics");
    const names = report.checks.map((check) => check.name);

    assert.ok(names.includes("cms.readiness"));
    assert.ok(names.includes("bun.runtime"));
    assert.equal(
      names.some((name) => name.includes("zibal")), false
    );
  }
);
