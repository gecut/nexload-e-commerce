"use client";

import { Button, Popover } from "@heroui/react";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useState } from "react";

import type { ContactChannelWithIcon } from "./channels-with-icons.comp";

import { fabShapeClassName, MENU_LABEL } from "./_fab-look.constants";
import { ChannelLink } from "./channel-link.comp";

const rowClassName =
  "type-body text-foreground rounded-soft flex min-h-11 items-center gap-3 px-3 font-semibold transition-colors duration-fast ease-standard pointer-fine:hover:bg-surface-secondary";

export type ContactMenuProps = {
  channels: readonly ContactChannelWithIcon[];
  /** What happened to the plain button before this one was loaded: it had the focus, and maybe a press. */
  takeOver?: { pressed: boolean };
};

/** The button of several channels with the list above it: outside press and Esc close it and return focus to the button. */
export function ContactMenu({ channels, takeOver }: ContactMenuProps) {
  const [isOpen, setOpen] = useState(takeOver?.pressed ?? false);

  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Button autoFocus={takeOver !== undefined} aria-label={MENU_LABEL} className={fabShapeClassName} type="button" isIconOnly variant="primary">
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
                  <span className="text-accent shrink-0 [&_svg]:size-5">{channel.icon}</span>
                  <span className="truncate">{channel.label}</span>
                </ChannelLink>
              </li>
            ))}
          </ul>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
