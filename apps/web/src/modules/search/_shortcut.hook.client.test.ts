import assert from "node:assert/strict";
import test from "node:test";

import { handleSearchShortcut, type SearchShortcutEvent } from "./_shortcut.hook.client";

type FakeTarget = { isContentEditable?: boolean; tagName: string };

function keydown(init: Partial<Omit<SearchShortcutEvent, "preventDefault" | "target">> & { target: FakeTarget }) {
  let prevented = false;
  const event: SearchShortcutEvent = {
    altKey: false,
    code: "",
    ctrlKey: false,
    defaultPrevented: false,
    isComposing: false,
    key: "",
    metaKey: false,
    shiftKey: false,
    ...init,
    preventDefault: () => {
      prevented = true;
    },
    target: init.target as unknown as EventTarget,
  };

  return { event, prevented: () => prevented };
}

/** `lands`: whether focus reaches a visible field (false below `lg`, where the field is hidden). */
function focusSpy(lands = true) {
  let calls = 0;

  return {
    calls: () => calls,
    focus: () => {
      calls += 1;

      return lands;
    },
  };
}

test('shortcut ignores "/" typed in an input', () => {
  const spy = focusSpy();
  const { event, prevented } = keydown({ code: "Slash", key: "/", target: { tagName: "INPUT" } });

  handleSearchShortcut(event, spy.focus);

  assert.equal(spy.calls(), 0);
  assert.equal(prevented(), false);
});

test('shortcut ignores "/" typed in a textarea, a select or a contenteditable element', () => {
  const spy = focusSpy();

  for (const target of [{ tagName: "TEXTAREA" }, { tagName: "SELECT" }, { isContentEditable: true, tagName: "DIV" }]) {
    handleSearchShortcut(keydown({ code: "Slash", key: "/", target }).event, spy.focus);
  }

  assert.equal(spy.calls(), 0);
});

test('shortcut focuses on "/" from the body', () => {
  const spy = focusSpy();
  const { event, prevented } = keydown({ code: "Slash", key: "/", target: { tagName: "BODY" } });

  handleSearchShortcut(event, spy.focus);

  assert.equal(spy.calls(), 1);
  assert.equal(prevented(), true);
});

test("shortcut focuses on ctrl+k", () => {
  const spy = focusSpy();

  handleSearchShortcut(keydown({ code: "KeyK", ctrlKey: true, key: "k", target: { tagName: "BODY" } }).event, spy.focus);

  assert.equal(spy.calls(), 1);
});

test("shortcut focuses on ⌘K, also on a Persian layout where the key reads «ن»", () => {
  const spy = focusSpy();

  handleSearchShortcut(keydown({ code: "KeyK", key: "ن", metaKey: true, target: { tagName: "BODY" } }).event, spy.focus);

  assert.equal(spy.calls(), 1);
});

test("plain k, ctrl+/ and an already handled event do nothing", () => {
  const spy = focusSpy();

  handleSearchShortcut(keydown({ code: "KeyK", key: "k", target: { tagName: "BODY" } }).event, spy.focus);
  handleSearchShortcut(keydown({ code: "Slash", ctrlKey: true, key: "/", target: { tagName: "BODY" } }).event, spy.focus);
  handleSearchShortcut(keydown({ code: "Slash", defaultPrevented: true, key: "/", target: { tagName: "BODY" } }).event, spy.focus);

  assert.equal(spy.calls(), 0);
});

test("a shortcut whose field is hidden or cannot take focus keeps the browser's own key", () => {
  const spy = focusSpy(false);
  const slash = keydown({ code: "Slash", key: "/", target: { tagName: "BODY" } });
  const ctrlK = keydown({ code: "KeyK", ctrlKey: true, key: "k", target: { tagName: "BODY" } });

  handleSearchShortcut(slash.event, spy.focus);
  handleSearchShortcut(ctrlK.event, spy.focus);

  assert.equal(spy.calls(), 2);
  assert.equal(slash.prevented(), false);
  assert.equal(ctrlK.prevented(), false);
});
