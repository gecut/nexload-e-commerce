import assert from "node:assert/strict";
import test from "node:test";

import { type ContactChannel, readContactChannels } from "./contact-channels.service";

type Row = { bannerText?: string | null; handle: string; kind: string; placements?: string[] | null };

function requestServing(channels: Row[], log: unknown[] = [],) {
  return {
    log,
    req: {
      payload: {
        findGlobal: (args: { overrideAccess?: boolean; slug: string },) => {
          log.push({ overrideAccess: args.overrideAccess, slug: args.slug, },);

          return Promise.resolve({ channels, },);
        },
      },
    } as never,
  };
}

test("rows keep order, get hrefs and labels, and empty banner text becomes null", async () => {
  const { req, } = requestServing([
    { bannerText: "", handle: "kolahatbox", kind: "instagram", placements: ["footer", "bogus",], },
    { bannerText: "سلام", handle: "09121234567", kind: "phone", placements: ["banner",], },
  ], [],);
  const [first, second,] = (await readContactChannels(req, () => {},)) as [ContactChannel, ContactChannel];

  assert.equal(first.kind, "instagram",);
  assert.equal(first.handle, "kolahatbox",);
  assert.equal(first.href, "https://instagram.com/kolahatbox",);
  assert.equal(first.label, "اینستاگرام",);
  assert.equal(first.bannerText, null,);
  assert.deepEqual(first.placements, ["footer",],);
  assert.equal(second.kind, "phone",);
  assert.equal(second.bannerText, "سلام",);
  assert.match(second.href, /^tel:/,);
});

test("a row whose handle fails the rule is skipped and warned about without the handle", async () => {
  const events: unknown[][] = [];
  const { req, } = requestServing([
    { handle: "123", kind: "phone", placements: ["footer",], },
    { handle: "kolahatbox", kind: "instagram", placements: ["footer",], },
  ],);
  const result = await readContactChannels(req, (...args: unknown[]) => events.push(args,),);

  assert.deepEqual(result.map((row,) => row.kind,), ["instagram",],);
  assert.equal(events.length, 1,);
  assert.equal(events[0]?.[0], "warn",);
  assert.equal(JSON.stringify(events,).includes("123",), false,);
});
