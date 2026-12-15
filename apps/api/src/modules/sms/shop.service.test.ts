import type { Logger } from "@repo/observability";

import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { describe, test } from "node:test";

import type { SmsCmsClient } from "@nexload-sdk/sms/server";

import { createSealer } from "@nexload-sdk/seal";
import { SmsError } from "@nexload-sdk/sms";

import { createShopSmsServer } from "./shop.service";

const { privateKey, publicKey } = generateKeyPairSync("x25519");

const sealPrivateKeys = [privateKey.export({ format: "pem", type: "pkcs8" }).toString()];

const sealer = createSealer({ publicKey: publicKey.export({ format: "pem", type: "spki" }).toString(), purpose: "nexload:sms" });

type Report = Parameters<SmsCmsClient["sms"]["reportMessage"]>[0];

type FakeCmsOptions = {
  provider: { providerId: string; providerType: string; sealedCredentials: string | null } | null
  claimError?: unknown
};

function createFakeCms(options: FakeCmsOptions) {
  const reports: Report[] = [];
  const cms = {
    sms: {
      claimMessages: async () => {
        if (options.claimError) throw options.claimError;

        return {
          messages: [{ claimedAt: new Date().toISOString(), messageId: "m1", receptor: "09121234567", template: "order-placed", tokens: { token: "1001" } }],
          provider: options.provider,
        };
      },
      getActiveProvider: async () => {
        throw new Error("the worker does not read the active provider");
      },
      recordImmediate: async () => ({ messageId: "m1" }),
      reportMessage: async (input: Report) => {
        reports.push(input);

        return { status: "sent" as const };
      },
    },
  } as unknown as SmsCmsClient;

  return { cms, reports };
}

describe("shop sms worker", () => {
  test("a claimed order-placed message goes out through the mock provider and is reported as sent", async () => {
    const sealedCredentials = await sealer.seal({ apiKey: "k-0123456789" });
    const { cms, reports } = createFakeCms({ provider: { providerId: "p1", providerType: "mock", sealedCredentials } });
    const worker = createShopSmsServer({ sealPrivateKeys, cms }).worker({ intervalMs: 60_000 });

    await worker.tick();

    const [report] = reports;

    assert.equal(reports.length, 1);
    assert.ok(report);
    assert.equal(report.messageId, "m1");
    assert.equal(report.result.outcome, "sent");
  });

  test("no active provider: the message is not reported as failed (it stays queued)", async () => {
    // The SDK worker never reports when CMS has no active provider: claimMessages answers provider null.
    const nullProvider = createFakeCms({ provider: null });

    await createShopSmsServer({ sealPrivateKeys, cms: nullProvider.cms }).worker({ intervalMs: 60_000 }).tick();
    assert.equal(nullProvider.reports.length, 0);

    // A failing claim (NO_ACTIVE_PROVIDER from CMS) is logged by the pass; nothing is reported either.
    const claimFails = createFakeCms({ claimError: new SmsError("NO_ACTIVE_PROVIDER"), provider: null });

    const errors: Array<Record<string, unknown>> = [];
    const capturing: Record<string, unknown> = {
      child: () => capturing,
      debug: () => undefined,
      error: (fields: Record<string, unknown>) => errors.push(fields),
      info: () => undefined,
      warn: () => undefined,
    };

    await createShopSmsServer({ cms: claimFails.cms, logger: capturing as unknown as Logger, sealPrivateKeys }).worker({ intervalMs: 60_000 }).tick();
    assert.equal(errors.length, 1);
    assert.equal(errors[0]?.event, "sms.messages.failed");
    assert.equal(claimFails.reports.filter((report) => report.result.outcome === "failed").length, 0);
    assert.equal(claimFails.reports.length, 0);
  });
});
