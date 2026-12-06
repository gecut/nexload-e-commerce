import assert from "node:assert/strict";
import test from "node:test";

import { announceSignedOut, signedOutEvent } from "./signed-out.util";

test("announceSignedOut dispatches the signed-out event that the cart and header listen for", () => {
  const target = new EventTarget();
  const received: string[] = [];
  target.addEventListener(signedOutEvent, (event) => received.push(event.type));

  announceSignedOut(target);

  assert.deepEqual(received, ["nexload:signed-out"]);
});
