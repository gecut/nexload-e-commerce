"use client";

import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { useRef } from "react";

import { useLazyPart } from "@/shared/lib/client";
import { PathnameBoundary } from "@/shared/ui";

import type { ContactChannelWithIcon } from "./contact-channel.types";

import { fabShapeClassName, MENU_LABEL } from "./_fab.constants";
import { ChannelLink } from "./channel-link.comp";
import { isCheckoutFlowPath } from "./chrome-routes.util";

// The single-channel link copies the HeroUI primary button: accent fill and its 0.97 press.
const fabLinkClassName = `${fabShapeClassName} bg-accent text-accent-foreground grid place-items-center transition-transform duration-fast ease-standard active:scale-[0.97] motion-reduce:active:scale-100`;

export type ContactFabProps = {
  /** The channels with the `fab` placement, in display order. */
  channels: readonly ContactChannelWithIcon[];
};

type FloatingContactProps = ContactFabProps & { first: ContactChannelWithIcon };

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
  return (
    <div className="z-sticky-bar contact-fab-offset fixed end-4" data-contact-fab="">
      {channels.length === 1 ? (
        <ChannelLink channel={first} className={`${fabLinkClassName} [&_svg]:size-6`} iconOnly>
          {first.icon}
        </ChannelLink>
      ) : (
        <DeferredContactMenu channels={channels} />
      )}
    </div>
  );
}

const loadMenu = () => import("./_contact-menu.comp.client").then((module) => module.ContactMenu);

/** The button of several channels. The menu comes after the page, or with the first press, and takes the press over. */
function DeferredContactMenu({ channels }: ContactFabProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pressedRef = useRef(false);
  const { loaded, request } = useLazyPart(loadMenu, {
    handover: () => (document.activeElement === buttonRef.current || pressedRef.current ? { pressed: pressedRef.current } : undefined),
  });

  if (loaded) return <loaded.Part channels={channels} takeOver={loaded.handover} />;

  return (
    <button
      ref={buttonRef}
      aria-expanded="false"
      aria-label={MENU_LABEL}
      className={`button button--primary button--icon-only ${fabShapeClassName}`}
      onClick={() => {
        pressedRef.current = true;
        request();
      }}
      type="button"
    >
      <ChatRoundDots aria-hidden className="size-6" />
    </button>
  );
}
