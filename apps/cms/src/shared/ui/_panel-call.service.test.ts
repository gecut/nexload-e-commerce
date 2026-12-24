import assert from "node:assert/strict";
import test from "node:test";

import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { runPanelCall, stateAfterReload } from "./_panel-call.service";

const UNKNOWN_OUTCOME = "معلوم نیست این کار ثبت شد یا نه. وضعیت و مبلغ‌های همین صفحه را نگاه کنید و اگر ثبت نشده بود، دوباره انجام دهید.";
const UNNAMED = "انجام نشد. دوباره تلاش کنید؛ اگر باز هم نشد، به مسئول فنی سایت خبر دهید.";

/** Writes down what a call does to the page, in its order. */
function recordEffects() {
  const steps: string[] = [];

  return {
    effects: {
      refresh: () => {
        steps.push("refresh");
      },
      reload: async (mayKeepOldView: boolean) => {
        await Promise.resolve();
        steps.push(mayKeepOldView ? "reload, or keep the old view" : "reload");
      },
      toast: (text: string) => {
        steps.push(`toast: ${text}`);
      },
    },
    steps,
  };
}

const refuse = (code: string, defined = true) => async () => {
  throw new CMSOperationError({ code, defined, message: "متن قرارداد", status: 409 });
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

test("a refused deed gives its sentence for its place, may keep the old view, and only reads the panel again", async () => {
  const { effects, steps } = recordEffects();
  const refusal = await runPanelCall(refuse("FORBIDDEN"), { done: "سفارش لغو شد.", place: "cancel" }, effects);

  assert.deepEqual(refusal, { place: "cancel", text: "شما اجازه این کار را ندارید. از مدیر بخواهید انجام دهد." });
  assert.deepEqual(steps, ["reload, or keep the old view"]);
});

test("a refused deed uses its own sentence for a conflict", async () => {
  const { effects } = recordEffects();
  const refusal = await runPanelCall(refuse("CONFLICT"), { conflict: "لغو نشد.", place: "cancel" }, effects);

  assert.deepEqual(refusal, { place: "cancel", text: "لغو نشد." });
});

test("an input that the client refused was never sent, so the old view may stay", async () => {
  const { effects, steps } = recordEffects();

  await runPanelCall(refuse("INPUT_VALIDATION_FAILED", false), { done: "تغییر مبلغ ثبت شد.", place: "amount" }, effects);

  assert.deepEqual(steps, ["reload, or keep the old view"]);
});

test("a deed without a certain answer may be saved: it says so, and no old view stays", async () => {
  const failures = [
    async () => {
      throw new Error("x");
    },
    refuse("TIMEOUT", false),
    refuse("INTERNAL_SERVER_ERROR", false),
  ];

  for (const failure of failures) {
    const { effects, steps } = recordEffects();
    const refusal = await runPanelCall(failure, { done: "تغییر مبلغ ثبت شد.", place: "amount" }, effects);

    assert.deepEqual(refusal, { place: "amount", text: UNKNOWN_OUTCOME });
    assert.deepEqual(steps, ["reload"]);
  }
});

test("a lost call that changes nothing keeps the sentence that asks to try again", async () => {
  const { effects } = recordEffects();
  const refusal = await runPanelCall(async () => {
    throw new Error("x");
  }, { place: "files" }, effects);

  assert.deepEqual(refusal, { place: "files", text: UNNAMED });
});

test("only a view that may stay outlives a failed reload", () => {
  const old = { kind: "ready", view: "old" } as const;
  const failed = { kind: "failed" } as const;
  const fresh = { kind: "ready", view: "new" } as const;

  assert.equal(stateAfterReload(old, failed, true), old);
  assert.equal(stateAfterReload(old, failed, false), failed);
  assert.equal(stateAfterReload({ kind: "loading" }, failed, true), failed);
  assert.equal(stateAfterReload(old, fresh, true), fresh);
  assert.equal(stateAfterReload(old, fresh, false), fresh);
});
