import type { ReactNode } from "react";

import type { ContactChannel } from "./contact-channel.types";

import { isDirectContactKind } from "./is-direct-contact-kind.util";

export type ChannelLinkProps = {
  channel: ContactChannel;
  children: ReactNode;
  className?: string;
  /** The link holds only an icon, so the Persian kind label becomes its accessible name. */
  iconOnly?: boolean;
  /** Runs on activation, before the link opens (a menu closes itself). */
  onClick?: () => void;
};

/** One channel as a link: `tel:` and `mailto:` open in place, everything else in a new tab. */
export function ChannelLink({
  channel,
  children,
  className,
  iconOnly = false,
  onClick,
}: ChannelLinkProps) {
  const opensInPlace = isDirectContactKind(channel.kind);

  return (
    <a
      aria-label={iconOnly ? channel.label : undefined}
      className={className}
      href={channel.href}
      onClick={onClick}
      {...(opensInPlace
        ? {}
        : { rel: "noopener noreferrer", target: "_blank" })}
    >
      {children}
    </a>
  );
}
