"use client";

import { Button } from "@heroui/react";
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
  /** The single channel with the `banner` placement, or `null` when staff ticked none. */
  channel: ContactChannel | null;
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
 * The fixed strip above the header with the banner channel. Its presence sets
 * `--top-banner-height` (globals.css), which moves the header down and grows every page's header
 * clearance; `data-top-banner-closed` on `<html>` hides it and clears the height. Hidden in the
 * checkout flow.
 */
export function TopBanner({ channel }: TopBannerProps) {
  const pathname = usePathname();

  if (channel === null) return null;

  const hidden = isCheckoutFlowPath(pathname);

  return (
    <>
      {/* Stays rendered on every page, so client navigation never creates it again. */}
      <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      {hidden ? null : (
        <aside
          aria-label="راه ارتباطی"
          className="z-header bg-accent text-accent-foreground focus-on-accent fixed inset-x-0 top-0 h-(--top-banner-height)"
          data-top-banner=""
        >
          <div className="site-container flex h-full items-center gap-2">
            {/* Mirrors the close button from sm, so the link sits in the exact middle. */}
            <span aria-hidden className="hidden size-11 shrink-0 sm:block" />
            <ChannelLink
              channel={channel}
              className="type-label rounded-soft flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 font-semibold pointer-fine:hover:underline"
            >
              <ChannelIcon className="size-4 shrink-0" kind={channel.kind} />
              <span className="truncate">{channel.bannerText ?? channel.label}</span>
            </ChannelLink>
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
