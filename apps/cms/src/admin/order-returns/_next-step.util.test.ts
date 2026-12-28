import assert from "node:assert/strict";
import test from "node:test";

import { returnNextStep } from "./_next-step.util";

void test("support hears that an admin has to decide or close, and an admin does not", () => {
  const open = [
    { actions: ["approve", "reject"], status: "pending" },
    { actions: ["close"], status: "approved" },
  ] as const;

  for (const { actions, status } of open) {
    assert.equal(returnNextStep({ actions: [...actions], request: { status } }).followUp, undefined, status);
    assert.match(returnNextStep({ actions: [], request: { status } }).followUp ?? "", /مدیر/u, status);
  }
});

void test("a finished request leaves nothing to do for anybody", () => {
  for (const status of ["rejected", "closed"] as const) {
    const step = returnNextStep({ actions: [], request: { status } });

    assert.equal(step.followUp, undefined);
    assert.match(step.sentence, /کاری لازم نیست/u);
  }
});
