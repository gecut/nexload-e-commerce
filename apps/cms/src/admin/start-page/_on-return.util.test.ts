import assert from "node:assert/strict";
import test from "node:test";

import { onReturn } from "./_on-return.util";

test("only a page that is shown again calls, and after the end nothing does", () => {
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" as DocumentVisibilityState });
  let calls = 0;
  const change = (state: DocumentVisibilityState) => {
    page.visibilityState = state;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  const stop = onReturn(page, () => {
    calls += 1;
  });

  assert.equal(calls, 0);
  change("hidden");
  assert.equal(calls, 0);
  change("visible");
  assert.equal(calls, 1);

  stop();
  change("hidden");
  change("visible");
  assert.equal(calls, 1);
});
