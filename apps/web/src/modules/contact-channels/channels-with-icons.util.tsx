import type { ContactChannel, ContactChannelWithIcon } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";

/** Draws the icon of each channel here, so a client component that shows channels holds none of the glyphs. */
export function channelsWithIcons(channels: readonly ContactChannel[]): ContactChannelWithIcon[] {
  return channels.map((channel) => ({ ...channel, icon: <ChannelIcon kind={channel.kind} /> }));
}
