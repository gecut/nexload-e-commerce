import assert from "node:assert/strict";
import test from "node:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { runPanelCall } from "./_panel-call.service";

/** Writes down what a call does to the page, in its order. */
function recordEffects() {
  const steps: string[] = [];

  return {
    effects: {
      refresh: () => {
        steps.push("refresh");
      },
      reload: async () => {
        await Promise.resolve();
        steps.push("reload");
      },
      toast: (text: string) => {
        steps.push(`toast: ${text}`);
      },
    },
    steps,
  };
}

const refuse = (code: string) => async () => {
  throw new CMSOperationError({ code, defined: true, message: "متن قرارداد", status: 409 });
};

test("a deed that is done says so, then reads the panel again, then the page", async () => {
  const { effects, steps } = recordEffects();
  const refusal = await runPanelCall(async () => ({}), { done: "ارسال ثبت شد.", place: "main" }, effects);

  assert.equal(refusal, null);
  assert.deepEqual(steps, ["toast: ارسال ثبت شد.", "reload", "refresh"]);
});

test("a call that changes nothing, such as a download, leaves the page alone", async () => {
  const { effects, steps } = recordEffects();

  assert.equal(await runPanelCall(async () => ({}), { place: "files" }, effects), null);
  assert.deepEqual(steps, []);
});

test("a refused deed gives its sentence for its place and only reads the panel again", async () => {
  const { effects, steps } = recordEffects();
  const refusal = await runPanelCall(refuse("FORBIDDEN"), { done: "سفارش لغو شد.", place: "cancel" }, effects);

  assert.deepEqual(refusal, { place: "cancel", text: "شما اجازه این کار را ندارید. از مدیر بخواهید انجام دهد." });
  assert.deepEqual(steps, ["reload"]);
});

test("a refused deed uses its own sentence for a conflict", async () => {
  const { effects } = recordEffects();
  const refusal = await runPanelCall(refuse("CONFLICT"), { conflict: "لغو نشد.", place: "cancel" }, effects);

  assert.deepEqual(refusal, { place: "cancel", text: "لغو نشد." });
});
