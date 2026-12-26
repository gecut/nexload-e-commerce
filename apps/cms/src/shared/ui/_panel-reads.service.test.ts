import assert from "node:assert/strict";
import test from "node:test";

import type { PanelState } from "./staff-panel.hook";

import { createPanelReads } from "./_panel-reads.service";

/** The panel as a person sees it. A read stays open until the test answers it. */
function panelOnScreen(view: string) {
  let state: PanelState<string> = { kind: "ready", view };
  const reads = createPanelReads<string>((update) => {
    state = update(state);
  });
  const slowRead = () => {
    const { promise, reject, resolve } = Promise.withResolvers<string>();

    return { answer: resolve, fail: reject, load: () => promise };
  };

  return { reads, shown: () => (state.kind === "ready" ? state.view : state.kind), slowRead };
}

test("a late answer of an older read does not bring the old view back", async () => {
  const { reads, shown, slowRead } = panelOnScreen("در حال آماده‌سازی");
  const afterSave = slowRead();
  const afterDeed = slowRead();
  const older = reads.readAfterChange(afterSave.load);
  const newer = reads.read(afterDeed.load, false);

  afterDeed.answer("ارسال‌شده");
  await newer;
  afterSave.answer("در حال آماده‌سازی");
  await older;
  assert.equal(shown(), "ارسال‌شده");
});

test("a late failure of an older read does not take the new view away", async () => {
  const { reads, shown, slowRead } = panelOnScreen("در حال آماده‌سازی");
  const afterSave = slowRead();
  const afterDeed = slowRead();
  const older = reads.readAfterChange(afterSave.load);
  const newer = reads.read(afterDeed.load, false);

  afterDeed.answer("ارسال‌شده");
  await newer;
  afterSave.fail(new Error("offline"));
  await older;
  assert.equal(shown(), "ارسال‌شده");
});

test("nothing shows after the page is gone", async () => {
  const { reads, shown, slowRead } = panelOnScreen("پیش از رفتن");
  const late = slowRead();
  const reading = reads.read(late.load, false);

  reads.cancel();
  late.answer("پس از رفتن");
  await reading;
  assert.equal(shown(), "پیش از رفتن");
});

const offline = async () => {
  throw new Error("offline");
};

test("the second read, after the panel's own refresh, keeps the view when it fails", async () => {
  const { reads, shown } = panelOnScreen("پیش از کار");

  await reads.read(async () => "پس از کار", false);
  reads.expectRefresh();
  await reads.readAfterChange(offline);
  assert.equal(shown(), "پس از کار");
});

test("a save of the form drops the old view when it cannot be read again", async () => {
  const { reads, shown } = panelOnScreen("نشانی قبلی");

  await reads.readAfterChange(offline);
  assert.equal(shown(), "failed");
});

test("only the next change belongs to the refresh, and a form that is typed in ends the wait for it", async () => {
  const twice = panelOnScreen("پیش از کار");

  twice.reads.expectRefresh();
  await twice.reads.readAfterChange(offline);
  assert.equal(twice.shown(), "پیش از کار");
  await twice.reads.readAfterChange(offline);
  assert.equal(twice.shown(), "failed");

  const typed = panelOnScreen("پیش از کار");

  typed.reads.expectRefresh();
  typed.reads.forgetRefresh();
  await typed.reads.readAfterChange(offline);
  assert.equal(typed.shown(), "failed");
});

test("a view that must go stays due when a newer read takes the place of the one that said so", async () => {
  const { reads, shown, slowRead } = panelOnScreen("نشانی قبلی");
  const afterSave = slowRead();
  const older = reads.readAfterChange(afterSave.load);

  // A refused deed may keep the view, but the saved form has made this one old.
  await reads.read(offline, true);
  afterSave.answer("نشانی تازه");
  await older;
  assert.equal(shown(), "failed");
});

test("a read says whether it worked", async () => {
  const { reads } = panelOnScreen("نما");

  assert.equal(await reads.read(async () => "نما", true), true);
  assert.equal(await reads.read(offline, true), false);
});
