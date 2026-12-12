import type { ContactChannel, ContactChannelKind } from "./contact-channel.types";

// A Record, not a list: a new kind fails to compile until it is classified here.
const isSocialKind: Record<ContactChannelKind, boolean> = {
  aparat: true,
  bale: true,
  eitaa: true,
  email: false,
  instagram: true,
  linkedin: true,
  phone: false,
  rubika: true,
  telegram: true,
  whatsapp: true,
};

/** Profile URLs of the shown social channels, for the organization `sameAs`: staff order, no duplicates. */
export function socialProfileUrls(channels: readonly ContactChannel[]): string[] {
  const urls = channels
    .filter((channel) => isSocialKind[channel.kind] && channel.placements.length > 0)
    .map((channel) => channel.href);

  return [...new Set(urls)];
}
