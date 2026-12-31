import { match } from "ts-pattern";
import * as z from "zod";

import { toEnglishDigits } from "@nexload-sdk/persian/digits";
import { normalizeIranLandline } from "@nexload-sdk/persian/identity";
import { toE164Mobile } from "@nexload-sdk/persian/mobile";
import { stripInvisible } from "@nexload-sdk/persian/text";

import { type ContactChannelKind, contactChannelKindLabels, type socialContactKinds } from "./contact-channel-kinds.constants";

// WhatsApp is a social kind in the picker but its handle is a phone number, so it has no username rule.
type SocialKind = Exclude<(typeof socialContactKinds)[number], "whatsapp">;

export type ContactHandleResult = { ok: true; handle: string } | { ok: false; message: string };

const socialRules: Record<SocialKind, { host: string; pattern: RegExp }> = {
  instagram: { host: "instagram\\.com", pattern: /^[A-Za-z0-9._]{1,30}$/u, },
  telegram: { host: "(?:t|telegram)\\.me", pattern: /^[A-Za-z][A-Za-z0-9_]{4,31}$/u, },
  eitaa: { host: "eitaa\\.com", pattern: /^[A-Za-z][A-Za-z0-9_]{2,31}$/u, },
  bale: { host: "ble\\.ir", pattern: /^[A-Za-z][A-Za-z0-9_]{2,31}$/u, },
  rubika: { host: "rubika\\.ir", pattern: /^[A-Za-z][A-Za-z0-9_]{2,31}$/u, },
  soroush: { host: "splus\\.ir", pattern: /^[A-Za-z][A-Za-z0-9_]{2,31}$/u, },
  aparat: { host: "aparat\\.com", pattern: /^[A-Za-z0-9_-]{1,64}$/u, },
  linkedin: { host: "linkedin\\.com", pattern: /^(company|in)\/[A-Za-z0-9-]{2,100}$/u, },
  // A YouTube handle is stored without its `@`; the href puts it back.
  youtube: { host: "youtube\\.com", pattern: /^[A-Za-z0-9._-]{3,30}$/u, },
  x: { host: "(?:x|twitter)\\.com", pattern: /^[A-Za-z0-9_]{1,15}$/u, },
};

const emailSchema = z.email();

function clean(input: string): string {
  return toEnglishDigits(stripInvisible(input)).trim();
}

function fail(message: string): ContactHandleResult {
  return { ok: false, message, };
}

function normalizeSocial(kind: SocialKind, cleaned: string): ContactHandleResult {
  const { host, pattern, } = socialRules[kind];
  const handle = cleaned
    // The scheme is optional: staff often paste `instagram.com/x` or `t.me/x`.
    .replace(new RegExp(`^(?:https?://)?(?:www\\.|m\\.)?${host}/`, "iu"), "")
    .replace(/^@/u, "")
    .replace(/[?#].*$/u, "")
    .replace(/\/+$/u, "");

  return pattern.test(handle) ? { ok: true, handle, } : fail(`نام کاربری یا لینک ${contactChannelKindLabels[kind]} درست نیست.`);
}

export function normalizeContactHandle(kind: ContactChannelKind, input: string): ContactHandleResult {
  const cleaned = clean(input);

  return match(kind)
    .with("phone", () => {
      const handle = toE164Mobile(cleaned) ?? normalizeIranLandline(cleaned);

      return handle ? { ok: true, handle, } as const : fail("شماره تلفن معتبر نیست.");
    })
    .with("whatsapp", () => {
      const handle = toE164Mobile(cleaned);

      return handle ? { ok: true, handle, } as const : fail("برای واتس‌اپ، شماره موبایل وارد کنید.");
    })
    .with("email", () => {
      const handle = cleaned.toLowerCase();

      return emailSchema.safeParse(handle).success ? { ok: true, handle, } as const : fail("ایمیل معتبر نیست.");
    })
    .with("instagram", "telegram", "eitaa", "bale", "rubika", "soroush", "aparat", "linkedin", "youtube", "x", (social) => normalizeSocial(social, cleaned))
    .exhaustive();
}

export function contactChannelHref(kind: ContactChannelKind, handle: string): string {
  return match(kind)
    .with("instagram", () => `https://instagram.com/${handle}`)
    .with("telegram", () => `https://t.me/${handle}`)
    .with("whatsapp", () => `https://wa.me/${handle.replace(/^\+/u, "")}`)
    .with("eitaa", () => `https://eitaa.com/${handle}`)
    .with("bale", () => `https://ble.ir/${handle}`)
    .with("rubika", () => `https://rubika.ir/${handle}`)
    .with("soroush", () => `https://splus.ir/${handle}`)
    .with("aparat", () => `https://www.aparat.com/${handle}`)
    .with("linkedin", () => `https://www.linkedin.com/${handle}`)
    .with("youtube", () => `https://www.youtube.com/@${handle}`)
    .with("x", () => `https://x.com/${handle}`)
    .with("phone", () => `tel:${handle}`)
    .with("email", () => `mailto:${handle}`)
    .exhaustive();
}
