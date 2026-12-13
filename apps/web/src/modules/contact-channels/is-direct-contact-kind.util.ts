import { match, P } from "ts-pattern";

import type { ContactChannelKind } from "./contact-channel.types";

/**
 * Phone and email: reached directly (`tel:`, `mailto:`) and shown as text. Every other kind is a
 * social profile on the web. Exhaustive, so a new kind fails to compile until it is classified here.
 */
export function isDirectContactKind(kind: ContactChannelKind): boolean {
  return match(kind)
    .with("phone", "email", () => true)
    .with(
      P.union("instagram", "telegram", "whatsapp", "eitaa", "bale", "rubika", "soroush", "aparat", "linkedin", "youtube", "x"),
      () => false,
    )
    .exhaustive();
}
