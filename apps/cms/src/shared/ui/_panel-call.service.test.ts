import assert from "node:assert/strict";
import test from "node:test";

import { UnsentError } from "@/shared/lib/unsent.errors";
import { CMSOperationError } from "@nexload-sdk/payload-operations/errors";

import { readPanelAgain, runPanelCall, stateAfterReload } from "./_panel-call.service";

const UNKNOWN_OUTCOME = "معلوم نیست این کار ثبت شد یا نه. همین صفحه را نگاه کنید و اگر ثبت نشده بود، دوباره انجام دهید.";
const UNNAMED = "انجام نشد. دوباره تلاش کنید؛ اگر باز هم نشد، به مسئول فنی سایت خبر دهید.";

/** Writes down what a call does to the page, in its order. `isReadable` says whether the panel can be read again. */
function recordEffects(isReadable = true) {
  const steps: string[] = [];

  return {
    effects: {
      refresh: () => {
        steps.push("refresh");
      },
      reload: async (mayKeepOldView: boolean) => {
        await Promise.resolve();
        steps.push(mayKeepOldView ? "reload, or keep the old view" : "reload");

        return isReadable;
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

test("a deed is over only when the page has its new values", async () => {
  const { effects, steps } = recordEffects();
  const refresh = async () => {
    await Promise.resolve();
    await Promise.resolve();
    steps.push("the new values are there");
  };

  await runPanelCall(async () => ({}), { done: "ارسال ثبت شد.", place: "main" }, { ...effects, refresh });
  steps.push("over");
  assert.deepEqual(steps.slice(-2), ["the new values are there", "over"]);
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

test("a refused deed uses its own sentence for a conflict, and the form follows the order that moved on", async () => {
  const { effects, steps } = recordEffects();
  const refusal = await runPanelCall(refuse("CONFLICT"), { conflict: "لغو نشد.", place: "cancel" }, effects);

  assert.deepEqual(refusal, { place: "cancel", text: "لغو نشد." });
  assert.deepEqual(steps, ["reload, or keep the old view", "refresh"]);
});

test("a conflict leaves the form alone when the panel cannot be read", async () => {
  const { effects, steps } = recordEffects(false);

  await runPanelCall(refuse("CONFLICT"), { done: "سفارش لغو شد.", place: "cancel" }, effects);

  assert.deepEqual(steps, ["reload, or keep the old view"]);
});

test("an input that the client refused was never sent, so the old view may stay", async () => {
  const { effects, steps } = recordEffects();

  await runPanelCall(refuse("INPUT_VALIDATION_FAILED", false), { done: "تغییر مبلغ ثبت شد.", place: "amount" }, effects);

  assert.deepEqual(steps, ["reload, or keep the old view"]);
});

test("a deed without a certain answer may be saved: it says so, no old view stays, and the form is read again", async () => {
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
    assert.deepEqual(steps, ["reload", "refresh"]);
  }
});

test("a form that must not be sent twice is gone after a lost answer, and the sentence goes to the first card", async () => {
  const { effects, steps } = recordEffects();
  const options = {
    done: "تغییر مبلغ ثبت شد.",
    onLost: () => {
      steps.push("lost");
    },
    place: "amount",
  };
  const lost = await runPanelCall(async () => {
    throw new Error("x");
  }, options, effects);

  assert.deepEqual(lost, { place: "main", text: UNKNOWN_OUTCOME });
  assert.deepEqual(steps, ["reload", "refresh", "lost"]);

  steps.length = 0;
  for (const code of ["FORBIDDEN", "CONFLICT"]) {
    assert.equal((await runPanelCall(refuse(code), options, effects))?.place, "amount", code);
  }
  assert.equal(await runPanelCall(async () => ({}), options, effects), null);
  assert.equal(steps.includes("lost"), false);
});

test("a deed that stopped before it was sent says why, and the old view may stay", async () => {
  const { effects, steps } = recordEffects();
  const options = {
    done: "فایل طرح عوض شد.",
    onLost: () => {
      steps.push("lost");
    },
    onUnsent: () => {
      steps.push("unsent");
    },
    place: "file-front",
  };
  const refusal = await runPanelCall(async () => {
    throw new UnsentError("این فایل خوانده نشد. دوباره انتخابش کنید.");
  }, options, effects);

  assert.deepEqual(refusal, { place: "file-front", text: "این فایل خوانده نشد. دوباره انتخابش کنید." });
  assert.deepEqual(steps, ["reload, or keep the old view", "unsent"]);

  steps.length = 0;
  await runPanelCall(refuse("BAD_REQUEST"), options, effects);
  assert.deepEqual(steps, ["reload, or keep the old view"], "the server refused it: the file can still be read");
});

test("the form waits for a read that works, also when a person asks for it", async () => {
  const lost = recordEffects(false);

  await runPanelCall(async () => {
    throw new Error("x");
  }, { done: "تغییر مبلغ ثبت شد.", place: "amount" }, lost.effects);
  assert.deepEqual(lost.steps, ["reload"]);

  for (const isReadable of [true, false]) {
    const { effects, steps } = recordEffects(isReadable);

    await readPanelAgain(effects);
    assert.deepEqual(steps, isReadable ? ["reload", "refresh"] : ["reload"]);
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
