import type { Plugin } from "payload";

import { smsTemplates } from "@repo/contracts/sms-templates";
import { createServiceLogger } from "@repo/observability";

import { cmsEnv, isAdmin, logSettledOperation } from "@/shared/lib";
import { kavenegarDescriptor, mockSmsDescriptor } from "@nexload-sdk/sms";
import { smsPlugin } from "@nexload-sdk/sms/payload";

/**
 * How long a finished message stays: it holds a phone number and the name of a customer. The time must stay above the
 * 24 hours of the daily limit, which counts these rows, and above the life of an idempotency key: the longest window
 * is the day of a low-stock alert, and the outbox gives an event up long before.
 */
const MESSAGE_RETENTION_MS = 90 * 24 * 60 * 60_000;

/** The SDK's SMS collections and operations, wired with the shop's templates and admin rule. */
export function createShopSmsPlugin(): Plugin {
  return smsPlugin({
    sealPublicKey: cmsEnv.sealPublicKey,
    serviceToken: cmsEnv.smsServiceToken,
    isAdmin: (req) => isAdmin(req.user),
    // The mock type stays in every environment: it is the `sms-providers.type` enum, and a schema that depends on
    // NODE_ENV would drop `mock` from a migration generated under production. A live mock provider cannot send
    // anyway: the API registers the mock adapter only outside production.
    providerTypes: [kavenegarDescriptor, mockSmsDescriptor],
    templates: smsTemplates,
    retention: { failedMs: MESSAGE_RETENTION_MS, sentMs: MESSAGE_RETENTION_MS, },
    retry: { maxTries: 5, baseDelayMs: 60_000, maxDelayMs: 3_600_000, },
    logFailures: false,
    onSettled: logSettledOperation,
    logger: createServiceLogger("cms", "sms").child({ component: "sms", }),
  });
}
