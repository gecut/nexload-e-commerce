"use client";

import { BellBing } from "@solar-icons/react-perf/category/notifications/Linear";

import { PathnameBoundary } from "@/shared/ui";

import type { ContactChannel } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";
import { ChannelLink } from "./channel-link.comp";
import { isCheckoutFlowPath } from "./chrome-routes.util";

export type TopBannerProps = {
  /** The channels with the `banner` placement, in staff order, shown as icons after the text. */
  channels: ContactChannel[];
  /** The staff-written announcement; `null` hides the banner, whatever channels it has. */
  text: string | null;
};

type AnnouncementProps = TopBannerProps & { text: string };

/**
 * The announcement strip at the top of the page: a notification icon and the staff text at the
 * start, the banner channels as icon links at the end. It sits in the page flow above the sticky
 * header and scrolls away like any content; its presence sets `--top-banner-height` (globals.css).
 * Hidden in the checkout flow.
 */
export function TopBanner({ channels, text }: TopBannerProps) {
  if (text === null) return null;

  return (
    <PathnameBoundary>
      {(pathname) => (isCheckoutFlowPath(pathname) ? null : <Announcement channels={channels} text={text} />)}
    </PathnameBoundary>
  );
}

function Announcement({ channels, text }: AnnouncementProps) {
  return (
    <aside
      aria-label="اطلاع‌رسانی"
      className="top-banner text-accent-foreground focus-on-accent"
      data-top-banner=""
    >
      {/* Below lg the bell and the channel icons sit in 2.75rem cells, the columns of the header's
          menu and cart buttons; from lg the bell starts at the container edge, like the logo. */}
      <div className="site-container flex h-full items-center gap-2">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center lg:w-auto lg:justify-start">
          <BellBing className="size-5" />
        </span>
        <p className="type-label min-w-0 flex-1 truncate font-semibold">{text}</p>
        {channels.length > 0 ? (
          <ul className="flex shrink-0 items-center">
            {channels.map((channel) => (
              <li key={`${channel.kind}:${channel.handle}`}>
                <ChannelLink
                  channel={channel}
                  className="rounded-soft flex size-11 items-center justify-center pointer-fine:hover:bg-white/15"
                  iconOnly
                >
                  <ChannelIcon className="size-5" kind={channel.kind} />
                </ChannelLink>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </aside>
  );
}
