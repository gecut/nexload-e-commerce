import assert from "node:assert/strict";
import test from "node:test";

import { announceSignedIn, signedInEvent } from "./signed-in.util";

test("announceSignedIn dispatches the signed-in event that the cart, header and wishlist listen for", () => {
  const target = new EventTarget();
  const received: string[] = [];
  target.addEventListener(signedInEvent, (event) => received.push(event.type));

  announceSignedIn(target);

  assert.deepEqual(received, ["nexload:signed-in"]);
});
