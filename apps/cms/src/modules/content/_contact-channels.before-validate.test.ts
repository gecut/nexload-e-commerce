import assert from "node:assert/strict";
import test from "node:test";

import { APIError } from "payload";

import { validateContactChannels } from "./_contact-channels.before-validate";

type HookArgs = Parameters<typeof validateContactChannels>[0];

function runHook(data: Record<string, unknown>,): unknown {
  return validateContactChannels({ data, } as unknown as HookArgs,);
}

test("a duplicate channel is rejected with status 400", () => {
  const data = {
    channels: [
      { handle: "kolahatbox", kind: "telegram", placements: ["banner",], },
      { handle: "@kolahatbox", kind: "telegram", placements: ["banner",], },
    ],
  };

  assert.throws(
    () => runHook(data,),
    (error: unknown) => error instanceof APIError && error.status === 400 && error.message.includes("دو بار",),
  );
});

test("several banner rows pass", () => {
  const data = {
    channels: [
      { handle: "kolahatbox", kind: "instagram", placements: ["banner",], },
      { handle: "kolahatbox", kind: "telegram", placements: ["banner",], },
    ],
  };

  assert.doesNotThrow(() => runHook(data,),);
});

test("a pasted handle is stored as the bare username", () => {
  const result = runHook({ channels: [{ handle: "@kolahatbox", kind: "telegram", placements: ["fab",], },], },);

  assert.deepEqual(result, { channels: [{ handle: "kolahatbox", kind: "telegram", placements: ["fab",], },], },);
});

test("an update without channels passes untouched", () => {
  const data = { other: 1, };

  assert.equal(runHook(data,), data,);
});
