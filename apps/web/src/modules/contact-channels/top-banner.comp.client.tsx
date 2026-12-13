"use client";

import { Button } from "@heroui/react";
import { BellBing } from "@solar-icons/react-perf/category/notifications/Linear";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { usePathname } from "next/navigation";

import { CLOSE_LABEL } from "@/shared/ui";

import type { ContactChannel } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";
import { ChannelLink } from "./channel-link.comp";
import { isCheckoutFlowPath } from "./chrome-routes.util";

const CLOSED_STORAGE_KEY = "kb:top-banner-closed";
const CLOSED_ATTRIBUTE = "data-top-banner-closed";

// Runs while the HTML parses, before the banner below it paints: a banner closed earlier in this
// tab never flashes and never pushes the header. A constant: no data is interpolated into it.
const PRE_PAINT_SCRIPT = `try{if(sessionStorage.getItem("${CLOSED_STORAGE_KEY}")==="1")document.documentElement.setAttribute("${CLOSED_ATTRIBUTE}","")}catch(e){}`;

export type TopBannerProps = {
  /** The channels with the `banner` placement, in staff order, shown as icons after the text. */
  channels: ContactChannel[];
  /** The staff-written announcement; `null` hides the banner, whatever channels it has. */
  text: string | null;
};

function closeBanner() {
  try {
    sessionStorage.setItem(CLOSED_STORAGE_KEY, "1");
  } catch {
    // Storage blocked (private mode, policy): the banner still closes for this page view; nothing to report.
  }
  document.documentElement.setAttribute(CLOSED_ATTRIBUTE, "");
  // The focused close button disappears with the banner, so focus moves to the page content.
  document.getElementById("main-content")?.focus({ preventScroll: true });
}

/**
 * The fixed announcement strip above the header: a notification icon and the staff text at the
 * start, the banner channels as icon links and the close button at the end. Its presence sets
 * `--top-banner-height` (globals.css), which moves the header down and grows every page's header
 * clearance; `data-top-banner-closed` on `<html>` hides it and clears the height. Hidden in the
 * checkout flow.
 */
export function TopBanner({ channels, text }: TopBannerProps) {
  const pathname = usePathname();

  if (text === null) return null;

  const hidden = isCheckoutFlowPath(pathname);

  return (
    <>
      {/* Stays rendered on every page, so client navigation never creates it again. */}
      <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      {hidden ? null : (
        <aside
          aria-label="اطلاع‌رسانی"
          className="z-header bg-accent text-accent-foreground focus-on-accent fixed inset-x-0 top-0 h-(--top-banner-height)"
          data-top-banner=""
        >
          <div className="site-container flex h-full items-center gap-1">
            <BellBing aria-hidden className="size-5 shrink-0" />
            <p className="type-label ms-1 min-w-0 flex-1 truncate font-semibold">{text}</p>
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
            <Button
              aria-label={CLOSE_LABEL}
              className="text-accent-foreground rounded-soft size-11 min-w-11 shrink-0 pointer-fine:hover:bg-white/15"
              onPress={closeBanner}
              type="button"
              isIconOnly
              variant="ghost"
            >
              <CloseCircle aria-hidden className="size-5" />
            </Button>
          </div>
        </aside>
      )}
    </>
  );
}
