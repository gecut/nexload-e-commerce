import { defineEntity, field } from "@nexload-sdk/payload-schema";

import { normalizeContactHandle } from "./contact-channel-handle.util";
import {
  type ContactChannelKind,
  contactChannelKindLabels,
  contactChannelKinds,
  contactChannelPlacementLabels,
  contactChannelPlacements
} from "./contact-channel-kinds.constants";

export {
  type ContactChannelKind,
  contactChannelKindLabels,
  contactChannelKinds,
  type ContactChannelPlacement,
  contactChannelPlacementLabels,
  contactChannelPlacements,
  socialContactKinds
} from "./contact-channel-kinds.constants";

export const contactChannelBounds = { bannerText: { maxLength: 60, }, channels: { maxRows: 20, }, } as const;

export const contactChannelsEntity = defineEntity({
  name: "ContactChannels",
  fields: {
    // The site-wide announcement in the top banner; empty hides the banner. Its icons are the `banner` channels.
    bannerText: field.text({
      nullable: true,
      trim: true,
      maxLength: contactChannelBounds.bannerText.maxLength,
      payload: {
        label: "متن نوار بالای سایت",
        admin: { description: "این متن بالای همه صفحه‌ها دیده می‌شود. برای برداشتن نوار، خالی بگذارید.", },
      },
    }),
    channels: field.array({
      maxRows: contactChannelBounds.channels.maxRows,
      payload: { label: "راه‌های ارتباطی", labels: { plural: "راه‌های ارتباطی", singular: "راه ارتباطی", }, },
      fields: {
        kind: field.select({
          required: true,
          values: contactChannelKinds,
          labels: contactChannelKindLabels,
          payload: { label: "نوع", },
        }),
        handle: field.text({
          required: true,
          trim: true,
          payload: {
            label: "نام کاربری، شماره یا ایمیل",
            admin: { rtl: false, className: "ltr-field", description: "لینک صفحه را هم می‌توانید وارد کنید.", },
          },
        }),
        placements: field.select({
          hasMany: true,
          values: contactChannelPlacements,
          labels: contactChannelPlacementLabels,
          payload: { label: "محل نمایش در سایت", },
        }),
      },
    }),
  },
});

type RuleRow = { kind: unknown; handle: unknown; placements?: unknown };

function isKind(value: unknown): value is ContactChannelKind {
  return (contactChannelKinds as readonly unknown[]).includes(value);
}

// The first Persian message for a rule the channel list breaks, or null when the list is valid.
export function contactChannelsRuleError(channels: ReadonlyArray<RuleRow>): string | null {
  const seen = new Set<string>();

  for (const row of channels) {
    if (!isKind(row.kind) || typeof row.handle !== "string") {
      return "نوع و نام کاربری، شماره یا ایمیل هر راه ارتباطی را وارد کنید.";
    }

    const result = normalizeContactHandle(row.kind, row.handle);

    if (!result.ok) {
      return result.message;
    }

    const key = `${row.kind}:${result.handle}`;

    if (seen.has(key)) {
      return `${contactChannelKindLabels[row.kind]} با این نام یا شماره دو بار وارد شده است. یکی را پاک کنید.`;
    }
    seen.add(key);
  }

  return null;
}
