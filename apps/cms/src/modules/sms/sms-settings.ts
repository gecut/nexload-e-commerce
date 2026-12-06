import type { FieldHook, PayloadRequest } from "payload";

import { SMS_TEMPLATE_KEYS, type SmsTemplateKey, smsTemplateKeySchema } from "@repo/schema/notifications/sms-template";
import {
  smsEventFieldName,
  smsSettingsBounds,
  smsSettingsDefaults,
  smsSettingsEntity,
} from "@repo/schema/settings/sms-settings";
import { z } from "zod";

import { cmsEnv } from "../../shared/lib/env.constants";
import { currentCmsLogger } from "../../shared/lib/logging.service";
import {
  readSettingsGlobal,
  settingBoolean,
  settingGroup,
  settingInteger,
  settingNullableText,
  settingRowList,
} from "../settings/_setting-values";
import { isMaskedSecret, maskSecret, openSecret, sealSecret } from "./secret-box";

export type SmsRuntimeSettings = {
  adminPhones: string[];
  apiKey: string | null;
  dailyLimitPerPhone: number;
  enabled: boolean;
  events: Record<SmsTemplateKey, { enabled: boolean; templateName: string | null }>;
};

export type SmsSendPlan =
  | { apiKey: string; send: true; template: string }
  | { reason: "disabled" | "event-off" | "no-key" | "no-template"; send: false };

// The request-context flag under which the `apiKey` field reads as its sealed value instead of the mask.
const INTERNAL_CONTEXT_KEY = "smsInternal";

const storedKey = (siblingDoc: Record<string, unknown> | undefined): string | null => {
  const stored = siblingDoc?.apiKey;

  return typeof stored === "string" && stored !== "" ? stored : null;
};

/**
 * Keeps the stored key for an empty or masked submission, else seals the new key.
 * The stored key comes from `siblingDocWithLocales` (the raw database value): `previousValue` has already
 * been through `afterRead`, so it holds the mask.
 */
export const apiKeyBeforeChange: FieldHook = ({ siblingDocWithLocales, value }) => {
  const submitted = typeof value === "string" ? value.trim() : "";

  if (submitted === "" || isMaskedSecret(submitted)) return storedKey(siblingDocWithLocales);

  return sealSecret(submitted, cmsEnv.smsSettingsEncryptionKey);
};

/** Admin and API reads see only the mask; an internal read sees the sealed value. */
export const apiKeyAfterRead: FieldHook = ({ context, value }) => {
  if (typeof value !== "string" || value === "") return null;
  if (context[INTERNAL_CONTEXT_KEY] === true) return value;
  const opened = openSecret(value, cmsEnv.smsSettingsEncryptionKey);

  return opened === null ? null : maskSecret(opened);
};

const eventSettingSchema = settingGroup({ enabled: settingBoolean(false,), templateName: settingNullableText(), },);

const storedEventsGroup = z.record(z.string(), z.unknown(),).catch({},);

// Stored under the camelCase field name of each key, read back keyed by the template key itself.
const eventsSchema = z.preprocess(
  (stored,) => {
    const group = storedEventsGroup.parse(stored,);

    return Object.fromEntries(SMS_TEMPLATE_KEYS.map((key,) => [key, group[smsEventFieldName(key,)],],),);
  },
  z.record(smsTemplateKeySchema, eventSettingSchema,),
);

// The entity's phone field; a stored row also carries Payload's row `id`, which the entity row schema rejects.
const adminPhoneRow = z.object({ phone: smsSettingsEntity.fields.adminPhones.schema.element.shape.phone, },);

const smsSettingsSchema = settingGroup({
  adminPhones: settingRowList(adminPhoneRow,)
    .transform((rows,) => rows.flatMap((row,) => (row.phone ? [row.phone,] : [])),),
  apiKey: settingNullableText(),
  dailyLimitPerPhone: settingInteger(smsSettingsBounds.dailyLimitPerPhone, smsSettingsDefaults.dailyLimitPerPhone,),
  enabled: settingBoolean(smsSettingsDefaults.enabled,),
  events: eventsSchema,
},);

function parseSmsSettings(raw: unknown,): SmsRuntimeSettings {
  return smsSettingsSchema.parse(raw,);
}

function openStoredKey(sealed: string | null,): string | null {
  if (sealed === null) return null;
  const opened = openSecret(sealed, cmsEnv.smsSettingsEncryptionKey,);

  if (opened === null) {
    // Config fallback: readSmsSettings uses COMMERCE_SMS_API_KEY instead.
    currentCmsLogger("sms-settings",).warn(
      { event: "sms.settings.key_unseal_failed", outcome: "failure", setting: "apiKey", },
      "Stored SMS provider key could not be opened; falling back to COMMERCE_SMS_API_KEY",
    );
  }

  return opened;
}

/**
 * Reads the SMS settings with the provider key in plain text. A missing or unreadable stored key falls back
 * to COMMERCE_SMS_API_KEY.
 */
export async function readSmsSettings(req: PayloadRequest,): Promise<SmsRuntimeSettings> {
  try {
    const settings = await readSettingsGlobal(req, "sms-settings", parseSmsSettings, { [INTERNAL_CONTEXT_KEY]: true, },);

    return { ...settings, apiKey: openStoredKey(settings.apiKey,) ?? (cmsEnv.commerceSmsApiKey || null), };
  } finally {
    // Payload keeps the Local API context on req.context; a later read on this request must see the mask.
    delete req.context[INTERNAL_CONTEXT_KEY];
  }
}

export function resolveSmsSend(settings: SmsRuntimeSettings, key: SmsTemplateKey,): SmsSendPlan {
  const event = settings.events[key];

  if (!settings.enabled) return { reason: "disabled", send: false, };
  if (!event.enabled) return { reason: "event-off", send: false, };
  if (event.templateName === null) return { reason: "no-template", send: false, };
  if (settings.apiKey === null) return { reason: "no-key", send: false, };

  return { apiKey: settings.apiKey, send: true, template: event.templateName, };
}
