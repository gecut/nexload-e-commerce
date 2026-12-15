import type { SmsTemplateKey, SmsTokens } from "@repo/schema/notifications/sms-template";
import type { PayloadRequest } from "payload";

import { sendLookup, type SmsSendResult } from "./kavenegar.adapter";
import { readSmsSettings, resolveSmsSend, type SmsRuntimeSettings, type SmsSendPlan } from "./settings.service";
import { buildSmsTokens, type SmsTokenData } from "./tokens.util";

// `no-key` and `no-template` belong to this legacy sender only: the SMS plugin worker holds the provider key.
export type SmsSkipped = { kind: "skipped"; reason: Extract<SmsSendPlan, { send: false }>["reason"] | "no-key" | "no-template" };

export type SmsTemplateSendResult = SmsSendResult | SmsSkipped;

/** Resolves the send plan from already-read settings and sends the built tokens. */
export async function sendPreparedSms(
  settings: SmsRuntimeSettings,
  input: { key: SmsTemplateKey; recipient: string; tokens: SmsTokens },
  fetchImplementation: typeof fetch = fetch,
): Promise<SmsTemplateSendResult> {
  const plan = resolveSmsSend(settings, input.key);

  if (!plan.send) return { kind: "skipped", reason: plan.reason, };
  const { templateName, } = settings.events[input.key];

  if (templateName === null) return { kind: "skipped", reason: "no-template", };
  if (settings.apiKey === null) return { kind: "skipped", reason: "no-key", };

  return sendLookup({
    apiKey: settings.apiKey,
    receptor: input.recipient,
    template: templateName,
    tokens: input.tokens,
  }, fetchImplementation);
}

/** Reads the SMS settings, builds the tokens of the message and sends it. */
export async function sendTemplateSms(
  req: PayloadRequest,
  input: { data: SmsTokenData; recipient: string },
): Promise<SmsTemplateSendResult> {
  const settings = await readSmsSettings(req);

  return sendPreparedSms(settings, {
    key: input.data.key,
    recipient: input.recipient,
    tokens: buildSmsTokens(input.data),
  });
}
