"use client";

import { Button, Popover } from "@heroui/react";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import { PathnameBoundary } from "@/shared/ui";

import type { ContactChannel } from "./contact-channel.types";

import { ChannelIcon } from "./channel-icon.comp";
import { ChannelLink } from "./channel-link.comp";
import { isCheckoutFlowPath } from "./chrome-routes.util";

const MENU_LABEL = "راه‌های ارتباطی";

// flat-exception: floating layer. The button floats over the page, so it takes shadow-overlay (inside
// contact-fab-halo, which adds a faint white glow for navy backgrounds) and no edge line.
const fabShapeClassName = "contact-fab-halo size-14 min-w-14 shrink-0 rounded-full";

// The single-channel link copies the HeroUI primary button: accent fill and its 0.97 press.
const fabLinkClassName = `${fabShapeClassName} bg-accent text-accent-foreground grid place-items-center transition-transform duration-fast ease-standard active:scale-[0.97] motion-reduce:active:scale-100`;

const rowClassName =
  "type-body text-foreground rounded-soft flex min-h-11 items-center gap-3 px-3 font-semibold transition-colors duration-fast ease-standard pointer-fine:hover:bg-surface-secondary";

export type ContactFabProps = {
  /** The channels with the `fab` placement, in display order. */
  channels: readonly ContactChannel[];
};

type FloatingContactProps = ContactFabProps & { first: ContactChannel };

/**
 * The floating contact button at the bottom inline-end corner. One channel: a link straight to it.
 * Several: a button that opens the list above it (HeroUI Popover: outside press and Esc close it
 * and return focus to the button). Hidden in the checkout flow; below lg it rises above whichever
 * mobile purchase bar or floating filter bar the page renders, found by the bar's own marker
 * (`contact-fab-offset`, globals.css).
 */
export function ContactFab({ channels }: ContactFabProps) {
  const [first] = channels;

  if (first === undefined) return null;

  return (
    <PathnameBoundary>
      {(pathname) => (isCheckoutFlowPath(pathname) ? null : <FloatingContact channels={channels} first={first} />)}
    </PathnameBoundary>
  );
}

function FloatingContact({ channels, first }: FloatingContactProps) {
  const [isOpen, setOpen] = useState(false);

  return (
    <div className="z-sticky-bar contact-fab-offset fixed end-4" data-contact-fab="">
      {channels.length === 1 ? (
        <ChannelLink channel={first} className={fabLinkClassName} iconOnly>
          <ChannelIcon className="size-6" kind={first.kind} />
        </ChannelLink>
      ) : (
        <Popover isOpen={isOpen} onOpenChange={setOpen}>
          <Button aria-label={MENU_LABEL} className={fabShapeClassName} type="button" isIconOnly variant="primary">
            {isOpen ? <CloseCircle aria-hidden className="size-6" /> : <ChatRoundDots aria-hidden className="size-6" />}
          </Button>
          {/* flat-exception: floating layer. */}
          <Popover.Content className="contact-fab-popover rounded-surface shadow-overlay bg-surface w-60" offset={12} placement="top end">
            <Popover.Dialog aria-label={MENU_LABEL} className="p-2">
              <ul className="grid gap-1">
                {channels.map((channel) => (
                  <li key={`${channel.kind}:${channel.handle}`}>
                    {/* A web channel opens a new tab and `tel:`/`mailto:` hand off to the device, so the list closes. */}
                    <ChannelLink channel={channel} className={rowClassName} onClick={() => setOpen(false)}>
                      <ChannelIcon className="text-accent size-5 shrink-0" kind={channel.kind} />
                      <span className="truncate">{channel.label}</span>
                    </ChannelLink>
                  </li>
                ))}
              </ul>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>
      )}
    </div>
  );
}
