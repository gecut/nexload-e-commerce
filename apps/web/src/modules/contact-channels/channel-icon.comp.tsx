import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { Letter } from "@solar-icons/react-perf/category/messages/Linear";
import { match, P } from "ts-pattern";

import type { ContactChannelKind } from "./contact-channel.types";

import { brandAssets } from "./_brand-assets.constants";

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
        "soroush",
        "aparat",
        "linkedin",
      ),
      (brand) => {
        const { layers, viewBox } = brandAssets[brand].glyph;

        return (
          <svg
            aria-hidden
            className={className}
            fill="currentColor"
            fillRule="evenodd"
            focusable="false"
            viewBox={viewBox}
          >
            {layers.map(({ d, opacity }) => (
              <path d={d} fillOpacity={opacity} key={d} />
            ))}
          </svg>
        );
      },
    )
    .exhaustive();
}
