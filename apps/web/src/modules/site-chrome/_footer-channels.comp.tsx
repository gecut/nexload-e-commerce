import type { ContactChannel } from "@/modules/contact-channels";

import { channelDisplayText, ChannelIcon, ChannelLink, isDirectContactKind } from "@/modules/contact-channels";
import { Ltr } from "@/shared/ui";

export type FooterChannelsProps = {
  /** The channels ticked for the footer, already in staff order. */
  channels: readonly ContactChannel[];
};

const textLinkClassName =
  "min-h-control-sm inline-flex w-fit items-center gap-2 font-semibold";
// `channel-brand-hover` turns each glyph to its brand colours on hover or keyboard focus.
const iconLinkClassName =
  "channel-brand-hover pointer-fine:hover:opacity-100 duration-fast ease-standard min-h-control-sm min-w-control-sm inline-flex items-center justify-center opacity-80 transition-opacity";

/** The footer contact channels: phone and email as text links, every other kind as one row of icons. */
export function FooterChannels({ channels }: FooterChannelsProps) {
  if (channels.length === 0) return null;

  const textChannels = channels.filter((channel) => isDirectContactKind(channel.kind));
  const iconChannels = channels.filter((channel) => !isDirectContactKind(channel.kind));

  return (
    <div className="type-body mt-7 grid gap-3">
      {textChannels.map((channel) => (
        <ChannelLink
          channel={channel}
          className={textLinkClassName}
          key={channel.href}
        >
          <ChannelIcon className="size-5" kind={channel.kind} />
          <Ltr>{channelDisplayText(channel)}</Ltr>
        </ChannelLink>
      ))}
      {iconChannels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1">
          {iconChannels.map((channel) => (
            <ChannelLink
              channel={channel}
              className={iconLinkClassName}
              iconOnly
              key={channel.href}
            >
              <ChannelIcon className="size-6" kind={channel.kind} />
            </ChannelLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
