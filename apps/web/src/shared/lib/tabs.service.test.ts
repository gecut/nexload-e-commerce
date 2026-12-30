import assert from "node:assert/strict";
import test from "node:test";

import { createTabs, type TabMessage } from "./tabs.service";

const delivered = () => new Promise((resolve) => setTimeout(resolve, 20));

function openTab(name: string) {
  const heard: TabMessage[] = [];
  const tabs = createTabs(() => new BroadcastChannel(name));

  for (const message of ["cart", "wishlist"] as const) tabs.listen(message, () => heard.push(message));

  return { ...tabs, heard };
}

test("the other tabs hear a message once, and the tab that sent it does not", async () => {
  const [here, there] = [openTab("tabs-1"), openTab("tabs-1")];

  here.tell("cart");
  await delivered();

  assert.deepEqual([here.heard, there.heard], [[], ["cart"]]);
  here.close();
  there.close();
});

test("a listener that left hears nothing more, and a tab hears again after it was put away and taken back", async () => {
  const [here, there] = [openTab("tabs-2"), openTab("tabs-2")];
  const extra: string[] = [];
  const leave = there.listen("cart", () => extra.push("cart"));

  leave();
  there.close();
  here.tell("cart");
  await delivered();
  assert.deepEqual(there.heard, []);

  there.open();
  here.tell("wishlist");
  await delivered();

  assert.deepEqual([there.heard, extra], [["wishlist"], []]);
  here.close();
  there.close();
});

test("something else on the channel is no message", async () => {
  const there = openTab("tabs-3");
  const stranger = new BroadcastChannel("tabs-3");

  stranger.postMessage({ type: "cart" });
  stranger.postMessage("toString");
  await delivered();

  assert.deepEqual(there.heard, []);
  stranger.close();
  there.close();
});

test("a browser without the channel goes on without the other tabs", () => {
  const tabs = createTabs(() => null);

  assert.doesNotThrow(() => {
    tabs.listen("cart", () => {});
    tabs.tell("cart");
    tabs.close();
  });
});
