import type { PayloadRequest } from "payload";

import {
  isSwitchableSmsTemplate,
  type SmsTemplateKey,
  SWITCHABLE_SMS_TEMPLATE_KEYS,
  type SwitchableSmsTemplateKey,
} from "@repo/schema/notifications/sms-template";
import {
  smsEventFieldName,
  smsSettingsBounds,
  smsSettingsDefaults,
  smsSettingsEntity,
} from "@repo/schema/settings/sms-settings";
import * as z from "zod";

import {
  readSettingsGlobal,
  settingBoolean,
  settingGroup,
  settingInteger,
  settingRowList,
} from "@/modules/settings";

export type SmsRuntimeSettings = {
  adminPhones: string[];
  dailyLimitPerPhone: number;
  enabled: boolean;
  events: Record<SwitchableSmsTemplateKey, { enabled: boolean }>;
};

export type SmsSendPlan =
  | { send: true }
  | { reason: "disabled" | "event-off"; send: false };

const eventSettingSchema = settingGroup({ enabled: settingBoolean(false,), },);

const storedEventsGroup = z.record(z.string(), z.unknown(),).catch({},);

// Stored under the camelCase field name of each key, read back keyed by the template key itself.
const eventsSchema = z.preprocess(
  (stored,) => {
    const group = storedEventsGroup.parse(stored,);

    return Object.fromEntries(SWITCHABLE_SMS_TEMPLATE_KEYS.map((key,) => [key, group[smsEventFieldName(key,)],],),);
  },
  z.record(z.enum(SWITCHABLE_SMS_TEMPLATE_KEYS,), eventSettingSchema,),
);

// The entity's phone field; a stored row also carries Payload's row `id`, which the entity row schema rejects.
const adminPhoneRow = z.object({ phone: smsSettingsEntity.fields.adminPhones.schema.element.shape.phone, },);

const smsSettingsSchema = settingGroup({
  adminPhones: settingRowList(adminPhoneRow,)
    .transform((rows,) => rows.flatMap((row,) => (row.phone ? [row.phone,] : [])),),
  dailyLimitPerPhone: settingInteger(smsSettingsBounds.dailyLimitPerPhone, smsSettingsDefaults.dailyLimitPerPhone,),
  enabled: settingBoolean(smsSettingsDefaults.enabled,),
  events: eventsSchema,
},);

function parseSmsSettings(raw: unknown,): SmsRuntimeSettings {
  return smsSettingsSchema.parse(raw,);
}

/** Reads the SMS settings: the switch, the admin phones, the daily limit and the switch of each event. */
export async function readSmsSettings(req: PayloadRequest,): Promise<SmsRuntimeSettings> {
  return readSettingsGlobal(req, "sms-settings", parseSmsSettings,);
}

/** The login code and the notice about a changed account have no switch: they go out whatever the settings say. */
export function resolveSmsSend(settings: SmsRuntimeSettings, key: SmsTemplateKey,): SmsSendPlan {
  if (!isSwitchableSmsTemplate(key,)) return { send: true, };
  const event = settings.events[key];

  if (!settings.enabled) return { reason: "disabled", send: false, };
  if (!event.enabled) return { reason: "event-off", send: false, };

  return { send: true, };
}
