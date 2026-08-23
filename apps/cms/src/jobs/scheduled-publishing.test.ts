import assert from "node:assert/strict";
import test from "node:test";

import { jobs } from "./index";

test("Payload scheduled publishing has an active default queue worker", () => {
  assert.ok(Array.isArray(jobs.autoRun));
  assert.equal(
    jobs.autoRun.some((worker) => worker.queue === "default"),
    true,
  );
});
