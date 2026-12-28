import assert from "node:assert/strict";
import test from "node:test";

import type { ReturnOptions } from "./_api.types";

import { returnRefusalText } from "./_return-draft.util";
import { openReturn } from "./_return-opening.service";

const open: ReturnOptions = {
  acceptedReasons: ["defect"],
  conditionText: "",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [],
  refusal: null,
};
const ended: ReturnOptions = { ...open, refusal: "window-ended" };
const stopped: ReturnOptions = { ...open, refusal: "disabled" };

test("open options lead to the form without another question to the server", async () => {
  const opening = await openReturn(open, () =>
    assert.fail("the server was asked"),
  );

  assert.deepEqual(opening, { kind: "form" });
});

test("a window that ended while the page was open answers with its reason", async () => {
  assert.deepEqual(await openReturn(null, async () => ended), {
    kind: "refused",
    message: returnRefusalText(ended),
  });
});

test("a shop that stopped returns answers too, although the page has no text for it", async () => {
  const opening = await openReturn(null, async () => stopped);

  assert.equal(returnRefusalText(stopped), null);
  assert.ok(opening.kind === "refused" && opening.message);
});

test("options that refused before are read again", async () => {
  assert.deepEqual(await openReturn(ended, async () => open), { kind: "form" });
});

test("options that cannot be read open nothing", async () => {
  assert.deepEqual(await openReturn(null, async () => null), {
    kind: "unread",
  });
});
