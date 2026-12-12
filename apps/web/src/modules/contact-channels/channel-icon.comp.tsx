import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { Letter } from "@solar-icons/react-perf/category/messages/Linear";
import { match, P } from "ts-pattern";

import type { ContactChannelKind } from "./contact-channel.types";

import { brandGlyphs } from "./_brand-glyphs.constants";

export type ChannelIconProps = {
  className?: string;
  kind: ContactChannelKind;
};

/** The icon of a channel kind: a monochrome brand glyph, or the Solar phone and letter. Decorative. */
export function ChannelIcon({ className, kind }: ChannelIconProps) {
  return match(kind)
    .with("phone", () => <Phone aria-hidden className={className} />)
    .with("email", () => <Letter aria-hidden className={className} />)
    .with(
      P.union(
        "instagram",
        "telegram",
        "whatsapp",
        "eitaa",
        "bale",
        "rubika",
        "aparat",
        "linkedin",
      ),
      (brand) => (
        <svg
          aria-hidden
          className={className}
          fill="currentColor"
          fillRule="evenodd"
          focusable="false"
          viewBox="0 0 24 24"
        >
          <path d={brandGlyphs[brand]} />
        </svg>
      ),
    )
    .exhaustive();
}
