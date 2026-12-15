import { smsTemplates } from "@repo/contracts/sms-templates";
import { createServiceLogger, type Logger } from "@repo/observability";

import type { SmsCmsClient } from "@nexload-sdk/sms/server";

import { createSmsServer, type SmsServer } from "@nexload-sdk/sms/server";
import { kavenegarAdapter, mockSmsAdapter } from "@nexload-sdk/sms/server/adapters";

import { apiEnv } from "../../shared/lib/env.constants";
import { smsCmsClient } from "./_cms.adapter";

export type ShopSmsServer = SmsServer<typeof smsTemplates>;

/** Builds the shop's SMS server. The factory exists so tests inject a fake CMS. */
export function createShopSmsServer (deps: {
  cms: SmsCmsClient
  fetch?: typeof fetch
  /** Defaults to the `api`/`sms` service logger; tests pass a capturing one. */
  logger?: Logger
  /** Defaults to the API's private key; tests pass their own pair. */
  sealPrivateKeys?: string[]
}): ShopSmsServer {
  return createSmsServer({
    adapters: [kavenegarAdapter, mockSmsAdapter()],
    cms: deps.cms,
    ...(deps.fetch ? { fetch: deps.fetch, } : {}),
    logger: deps.logger ?? createServiceLogger(
      "api", "sms"
    ),
    sealPrivateKeys: deps.sealPrivateKeys ?? [apiEnv.sealPrivateKey],
    templates: smsTemplates,
  });
}

export const smsServer: ShopSmsServer = createShopSmsServer({ cms: smsCmsClient, });
