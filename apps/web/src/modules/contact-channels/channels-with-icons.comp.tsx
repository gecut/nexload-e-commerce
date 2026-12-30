import type { ReactNode } from "react";

import type { ContactChannel } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";

/** A channel with its icon drawn on the server: the brand glyphs together are 12 KB of script. */
export type ContactChannelWithIcon = ContactChannel & { icon: ReactNode };

/** Draws the icon of each channel here, so a client component that shows channels holds none of the glyphs. */
export function channelsWithIcons(channels: readonly ContactChannel[]): ContactChannelWithIcon[] {
  return channels.map((channel) => ({ ...channel, icon: <ChannelIcon kind={channel.kind} /> }));
}
