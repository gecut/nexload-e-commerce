import type { ContactChannel } from "./contact-channel.types";

import { channelsFor } from "./channels-for.util";

/** The channel shown as the store's own support line: first phone, else first email, on the contact page. */
export function primarySupportChannel(
  channels: readonly ContactChannel[],
): ContactChannel | null {
  const onPage = channelsFor(channels, "contact-page");

  return (
    onPage.find((channel) => channel.kind === "phone") ??
    onPage.find((channel) => channel.kind === "email") ??
    null
  );
}
