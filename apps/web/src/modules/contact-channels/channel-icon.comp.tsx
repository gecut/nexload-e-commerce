import type { CSSProperties } from "react";

import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { Letter } from "@solar-icons/react-perf/category/messages/Linear";
import { match, P } from "ts-pattern";

import type { ContactChannelKind } from "./contact-channel.types";

import { brandAssets } from "./_brand-assets-look.constants";

export type ChannelIconProps = {
  className?: string;
  kind: ContactChannelKind;
};

/**
 * The icon of a channel kind: a monochrome brand glyph, or the Solar phone and letter. Decorative.
 * A brand glyph carries its colours as `--glyph-color`; a link with `channel-brand-hover` shows them.
 */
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
        "youtube",
        "x",
      ),
      (brand) => {
        const { color: brandColor, glyph } = brandAssets[brand];

        return (
          <svg
            aria-hidden
            className={className ? `channel-glyph ${className}` : "channel-glyph"}
            fill="currentColor"
            fillRule="evenodd"
            focusable="false"
            viewBox={glyph.viewBox}
          >
            {glyph.layers.map(({ color, d, opacity }) => (
              <path
                d={d}
                fillOpacity={opacity}
                key={d}
                style={{ "--glyph-color": color ?? brandColor } as CSSProperties}
              />
            ))}
          </svg>
        );
      },
    )
    .exhaustive();
}
