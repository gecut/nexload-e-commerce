import assert from "node:assert/strict";
import test from "node:test";

import { type ContactChannel, readContactChannels } from "./contact-channels.service";

type Row = { handle: string; kind: string; placements?: string[] | null };

function requestServing(channels: Row[], log: unknown[] = [], bannerText: string | null = null,) {
  return {
    log,
    req: {
      payload: {
        findGlobal: (args: { overrideAccess?: boolean; slug: string },) => {
          log.push({ overrideAccess: args.overrideAccess, slug: args.slug, },);

          return Promise.resolve({ bannerText, channels, },);
        },
      },
    } as never,
  };
}

test("rows keep order and get hrefs and labels", async () => {
  const { req, } = requestServing([
    { handle: "kolahatbox", kind: "instagram", placements: ["footer", "bogus",], },
    { handle: "09121234567", kind: "phone", placements: ["banner",], },
  ], [],);
  const { channels, } = await readContactChannels(req, () => {},);
  const [first, second,] = channels as [ContactChannel, ContactChannel];

  assert.equal(first.kind, "instagram",);
  assert.equal(first.handle, "kolahatbox",);
  assert.equal(first.href, "https://instagram.com/kolahatbox",);
  assert.equal(first.label, "اینستاگرام",);
  assert.deepEqual(first.placements, ["footer",],);
  assert.equal("bannerText" in first, false,);
  assert.equal(second.kind, "phone",);
  assert.match(second.href, /^tel:/,);
});

test("the banner text comes from the global and an empty one becomes null", async () => {
  assert.equal((await readContactChannels(requestServing([], [], "ارسال رایگان",).req, () => {},)).bannerText, "ارسال رایگان",);
  assert.equal((await readContactChannels(requestServing([], [], "",).req, () => {},)).bannerText, null,);
});

test("a row whose handle fails the rule is skipped and warned about without the handle", async () => {
  const events: unknown[][] = [];
  const { req, } = requestServing([
    { handle: "123", kind: "phone", placements: ["footer",], },
    { handle: "kolahatbox", kind: "instagram", placements: ["footer",], },
  ],);
  const result = await readContactChannels(req, (...args: unknown[]) => events.push(args,),);

  assert.deepEqual(result.channels.map((row,) => row.kind,), ["instagram",],);
  assert.equal(events.length, 1,);
  assert.equal(events[0]?.[0], "warn",);
  assert.equal(JSON.stringify(events,).includes("123",), false,);
});
