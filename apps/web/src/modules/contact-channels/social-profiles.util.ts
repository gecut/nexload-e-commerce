import type { ContactChannel } from "./contact-channel.types";

import { isDirectContactKind } from "./is-direct-contact-kind.util";

/** Profile URLs of the shown social channels, for the organization `sameAs`: staff order, no duplicates. */
export function socialProfileUrls(channels: readonly ContactChannel[]): string[] {
  const urls = channels
    .filter((channel) => !isDirectContactKind(channel.kind) && channel.placements.length > 0)
    .map((channel) => channel.href);

  return [...new Set(urls)];
}
