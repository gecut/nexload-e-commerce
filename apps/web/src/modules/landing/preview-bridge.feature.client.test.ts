import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";

import { useLandingPreviewBridge } from "./preview-bridge.feature.client";

/** Opens the preview from a window of the panel, and gives what the panel hears. */
async function openPreview() {
  const heard: unknown[] = [];
  const panel = { postMessage: (message: unknown, target: string) => heard.push([message, target]) };
  const page = await runFeature(() => {
    // The panel is there before the effects of the page run.
    Object.defineProperty(window, "opener", { configurable: true, value: panel });
    useLandingPreviewBridge();
  });

  return { ...page, heard, panel };
}

function tell(source: unknown, data: unknown) {
  window.dispatchEvent(Object.assign(new Event("message"), { data, source }));
}

/** Presses an element of the page and tells whether the press got through to it. */
function pressed(html: string, type: string, key?: string): boolean {
  document.body.innerHTML = html;
  const target = document.body.querySelector("[data-target]");
  let hasArrived = false;

  target?.addEventListener(type, () => {
    hasArrived = true;
  });
  target?.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { key }));

  return hasArrived;
}

test("the panel hears once that the page is ready, and each save reads the draft again", async () => {
  const preview = await openPreview();

  assert.deepEqual(preview.heard, [[{ ready: true, type: "payload-live-preview" }, "*"]]);
  await preview.act(() => tell(preview.panel, { type: "payload-document-event" }));
  assert.deepEqual(preview.router, ["refresh"]);
  await preview.close();
});

test("a message of another window or of another kind reads nothing", async () => {
  const preview = await openPreview();

  await preview.act(() => tell({}, { type: "payload-document-event" }));
  await preview.act(() => tell(preview.panel, { type: "something-else" }));
  await preview.act(() => tell(preview.panel, "payload-document-event"));

  assert.deepEqual(preview.router, []);
  await preview.close();
});

test("nothing in the preview leaves the page or changes data, but a question still opens", async () => {
  const preview = await openPreview();
  const link = '<a data-target href="/shop">فروشگاه</a>';
  const question = '<section id="faq"><button aria-expanded="false" data-target>ارسال</button></section>';

  for (const type of ["click", "auxclick", "pointerdown", "pointerup"]) {
    assert.equal(pressed(link, type), false, type);
    assert.equal(pressed(question, type), true, type);
  }
  assert.equal(pressed(link, "keydown", "Enter"), false);
  assert.equal(pressed(link, "keydown", "Tab"), true);
  assert.equal(pressed("<form data-target></form>", "submit"), false);
  await preview.close();
});
