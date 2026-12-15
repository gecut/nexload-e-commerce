import type { PayloadRequest } from "payload";

import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import test from "node:test";

import { createLocalReq } from "payload";

import { integrationPayload } from "../../../test/integration";
import { isUnderSmsDailyLimit } from "./daily-limit.service";
import { countSmsToPhoneSince } from "./phone-count.service";

const payload = await integrationPayload();

const DAY_MS = 24 * 60 * 60_000;

function uniquePhone(): string {
  return `0912${String(randomInt(0, 10_000_000)).padStart(7, "0")}`;
}

if (!payload) {
  test.skip("TEST_DATABASE_URL is not set", () => {});
} else {
  const database = payload;

  async function localReq(): Promise<PayloadRequest> {
    return createLocalReq({ context: { skipRevalidate: true, }, }, database);
  }

  async function seedMessage(
    receptor: string,
    status: "failed" | "queued" | "sent",
    createdAt?: Date,
    template = "order-placed",
  ): Promise<void> {
    await database.create({
      collection: "sms-messages",
      data: {
        claims: 0,
        createdAt: createdAt?.toISOString(),
        heldTries: 0,
        mode: "queued",
        receptor,
        status,
        template,
        tries: 0,
      },
      overrideAccess: true,
    });
  }

  const settings = (adminPhones: string[] = []) => ({ adminPhones, dailyLimitPerPhone: 2, });

  test("two queued messages reach a limit of 2", async () => {
    const phone = uniquePhone();

    await seedMessage(phone, "queued");
    assert.equal(await isUnderSmsDailyLimit(await localReq(), settings(), phone, { exemptAdminPhones: false, overrideAccess: true, }), true);
    await seedMessage(phone, "sent");
    assert.equal(await isUnderSmsDailyLimit(await localReq(), settings(), phone, { exemptAdminPhones: false, overrideAccess: true, }), false);
  });

  test("a sent login code counts once: its challenge, not its otp sms-messages row", async () => {
    const phone = uniquePhone();
    // A login challenge stores the canonical form; the daily limit asks with it too.
    const canonical = `+98${phone.slice(1)}`;

    await database.create({
      collection: "auth-challenges",
      data: {
        attempts: 0,
        codeHash: "unused",
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        phone: canonical,
        purpose: "login",
        token: `token-${canonical}`,
      },
      overrideAccess: true,
    });
    await seedMessage(phone, "sent", undefined, "otp");
    assert.equal(await countSmsToPhoneSince(await localReq(), canonical, new Date(Date.now() - DAY_MS), { overrideAccess: true, }), 1);
    await seedMessage(phone, "sent");
    assert.equal(await countSmsToPhoneSince(await localReq(), canonical, new Date(Date.now() - DAY_MS), { overrideAccess: true, }), 2);
  });

  test("a failed message is not counted", async () => {
    const phone = uniquePhone();

    await seedMessage(phone, "failed");
    await seedMessage(phone, "failed");
    await seedMessage(phone, "queued");
    assert.equal(await countSmsToPhoneSince(await localReq(), phone, new Date(Date.now() - DAY_MS), { overrideAccess: true, }), 1);
  });

  test("a message older than 24 hours is not counted", async () => {
    const phone = uniquePhone();

    await seedMessage(phone, "sent", new Date(Date.now() - DAY_MS - 60_000));
    await seedMessage(phone, "sent");
    assert.equal(await countSmsToPhoneSince(await localReq(), phone, new Date(Date.now() - DAY_MS), { overrideAccess: true, }), 1);
  });

  test("a phone in international form counts the messages stored as 09XXXXXXXXX", async () => {
    const phone = uniquePhone();

    await seedMessage(phone, "queued");
    assert.equal(
      await countSmsToPhoneSince(await localReq(), `+98${phone.slice(1)}`, new Date(Date.now() - DAY_MS), { overrideAccess: true, }),
      1,
    );
  });

  test("a sent legacy delivery of the last 24 hours still counts", async () => {
    const phone = uniquePhone();
    const canonical = `+98${phone.slice(1)}`;

    await database.create({
      collection: "notification-deliveries",
      data: {
        attempts: 1,
        channel: "sms",
        idempotencyKey: `test:${canonical}`,
        nextAttemptAt: new Date().toISOString(),
        notification: null,
        provider: "kavenegar",
        recipient: canonical,
        sentAt: new Date().toISOString(),
        status: "sent",
        templateKey: "order-placed",
        tokens: { token: "NX-1001", },
      },
      overrideAccess: true,
    });
    await seedMessage(phone, "queued");
    assert.equal(await countSmsToPhoneSince(await localReq(), canonical, new Date(Date.now() - DAY_MS), { overrideAccess: true, }), 2);
  });

  test("an admin phone is exempt only when exemptAdminPhones is true", async () => {
    const phone = uniquePhone();

    await seedMessage(phone, "queued");
    await seedMessage(phone, "queued");
    assert.equal(await isUnderSmsDailyLimit(await localReq(), settings([phone]), phone, { exemptAdminPhones: true, overrideAccess: true, }), true);
    assert.equal(await isUnderSmsDailyLimit(await localReq(), settings([phone]), phone, { exemptAdminPhones: false, overrideAccess: true, }), false);
  });
}
