import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";

import type { SmsCmsClient } from "@nexload-sdk/sms/server";

import { createSealer } from "@nexload-sdk/seal";
import { createOpener } from "@nexload-sdk/seal/open";
import { SMS_SEAL_PURPOSE } from "@nexload-sdk/sms";

import { readKavenegarCredit, runCreditOnce } from "./credit.job";

const { privateKey, publicKey } = generateKeyPairSync("x25519");
const sealer = createSealer({
  publicKey: publicKey.export({ format: "pem", type: "spki" }).toString(),
  purpose: SMS_SEAL_PURPOSE,
});
const opener = createOpener({
  privateKeys: [privateKey.export({ format: "pem", type: "pkcs8" }).toString()],
  purpose: SMS_SEAL_PURPOSE,
});

const API_KEY = "k-secret-0123456789";

async function fakeSmsCms(providerType: string) {
  const sealedCredentials = await sealer.seal({ apiKey: API_KEY, });

  return {
    sms: { getActiveProvider: async () => ({ providerId: "p1", providerType, sealedCredentials, }), },
  } as unknown as SmsCmsClient;
}

function fakeShopCms() {
  const recorded: Array<{ credit: number | null; readAt: string }> = [];

  return {
    cms: { operations: { sms: { recordCredit: async (input: { credit: number | null; readAt: string }) => {
      recorded.push(input);

      return { ok: true as const, };
    }, }, }, },
    recorded,
  };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, });

test("kavenegar: the remaining credit is recorded", async () => {
  const urls: string[] = [];
  const shop = fakeShopCms();

  await runCreditOnce({
    cms: shop.cms,
    fetch: async (input) => {
      urls.push(String(input));

      return json({ entries: { remaincredit: 51_200, }, return: { status: 200, }, });
    },
    opener,
    smsCms: await fakeSmsCms("kavenegar"),
  });

  assert.equal(urls.length, 1);
  assert.equal(urls[0], `https://api.kavenegar.com/v1/${API_KEY}/account/info.json`);
  assert.equal(shop.recorded.length, 1);
  assert.equal(shop.recorded[0]?.credit, 51_200);
  assert.ok(!Number.isNaN(Date.parse(String(shop.recorded[0].readAt))));
});

test("kavenegar answers status 403: credit null is recorded", async () => {
  const shop = fakeShopCms();

  await runCreditOnce({
    cms: shop.cms,
    fetch: async () => json({ return: { status: 403, }, }, 403),
    opener,
    smsCms: await fakeSmsCms("kavenegar"),
  });

  assert.equal(shop.recorded.length, 1);
  assert.equal(shop.recorded[0]?.credit, null);
});

test("a provider of type mock: no fetch and nothing recorded", async () => {
  const shop = fakeShopCms();
  let fetched = 0;

  await runCreditOnce({
    cms: shop.cms,
    fetch: async () => {
      fetched += 1;

      return json({});
    },
    opener,
    smsCms: await fakeSmsCms("mock"),
  });

  assert.equal(fetched, 0);
  assert.equal(shop.recorded.length, 0);
  assert.equal(await readKavenegarCredit({ cms: await fakeSmsCms("mock"), fetch, opener, }), undefined);
});

test("no log record holds the key or the URL, even when the fetch error message carries them", async () => {
  const capture = captureLogs("api", "debug");
  const shop = fakeShopCms();

  await runCreditOnce({
    cms: shop.cms,
    fetch: async (input) => {
      throw new TypeError(`fetch failed for ${String(input)}`);
    },
    opener,
    smsCms: await fakeSmsCms("kavenegar"),
  });
  await runCreditOnce({
    cms: shop.cms,
    fetch: async () => json({ entries: { remaincredit: 5, }, return: { status: 200, }, }),
    opener,
    smsCms: await fakeSmsCms("kavenegar"),
  });
  // A failing CMS record call is logged too; its error must not leak either.
  await runCreditOnce({
    cms: { operations: { sms: { recordCredit: async () => {
      throw new Error(`down ${API_KEY} https://api.kavenegar.com/v1/${API_KEY}/account/info.json`);
    }, }, }, },
    fetch: async () => json({ entries: { remaincredit: 5, }, return: { status: 200, }, }),
    opener,
    smsCms: await fakeSmsCms("kavenegar"),
  });

  assert.equal(shop.recorded[0]?.credit, null);
  assert.ok(capture.lines.length > 0);
  for (const line of capture.lines) {
    assert.ok(!line.includes(API_KEY), "the key is logged");
    assert.ok(!line.includes("api.kavenegar.com"), "the URL is logged");
  }
});
