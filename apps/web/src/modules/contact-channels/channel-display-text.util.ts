import { toPersianDigits } from "@nexload-sdk/persian/digits";
import { formatIranMobile } from "@nexload-sdk/persian/mobile";

import type { ContactChannel } from "./contact-channel.types";

/**
 * The text a phone or email link shows. A mobile reads in national format, any other phone keeps its
 * stored value; both use Persian digits. The `href` keeps the canonical handle. Email is unchanged.
 */
export function channelDisplayText(
  channel: Pick<ContactChannel, "handle" | "kind">,
): string {
  if (channel.kind !== "phone") return channel.handle;

  return toPersianDigits(formatIranMobile(channel.handle) ?? channel.handle);
}
