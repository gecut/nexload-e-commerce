import type { CSSProperties, ReactNode } from "react";

import { cn, Radio } from "@heroui/react";
import { match } from "ts-pattern";

export type RadioTileProps = {
  /**
   * `soft` (default): a flat tile on a surface-secondary fill, one step darker
   * on hover; selection is a soft accent fill with accent text. `plain`: no
   * fill at rest; hover and selection tint the background (dense lists such
   * as the catalog categories). `option`: the builder look shared with its
   * chips (`option-surface`): solid accent once selected.
   */
  appearance?: "option" | "plain" | "soft";
  /** Accessible name when the tile has no text of its own. */
  "aria-label"?: string;
  /** The tile content; a function receives the selection state. */
  children?: ReactNode | ((state: { isSelected: boolean }) => ReactNode);
  /**
   * Layout and padding of the tile, merged over the base with tailwind-merge.
   * State overrides use the `data-[selected=true]:` and
   * `data-[hovered=true]:not-data-[selected=true]:` variants.
   */
  className?: string;
  /** `card` for page-level choices (checkout), `control` for compact tiles. */
  radius?: "card" | "control";
  style?: CSSProperties;
  value: string;
};

const tileBaseClassName = cn(
  // The HeroUI radio wrapper is a column flex box that a grid row stretches; `flex-1` lets the tile fill it, so tiles in one row share a height.
  "relative m-0 w-full flex-1 cursor-pointer text-start font-normal outline-none",
  // Selection is a colour change on the strong ease-out; a press settles the tile slightly, so the
  // interface answers before the selection lands. A big tile moves less than a button (0.98).
  "transition-[background-color,color,scale] duration-fast ease-standard motion-safe:active:scale-[0.98]",
  // `outline-none` clears the outline-style property; the focus variants below set it back to solid, or their width and colour draw nothing.
  /* flat-exception: focus ring. */
  "data-[focus-visible=true]:outline-solid data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2 data-[focus-visible=true]:outline-accent",
  "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
);

/**
 * One selectable tile in a HeroUI `RadioGroup`: a label that wraps the native
 * radio input, so pressing anywhere on the tile selects it. Callers pass the
 * layout; the tile owns the fill, selection, hover and focus styles.
 */
export function RadioTile({
  appearance = "soft",
  "aria-label": ariaLabel,
  children,
  className,
  radius = "control",
  style,
  value,
}: RadioTileProps) {
  const appearanceClassName = match(appearance)
    .with("soft", () =>
      cn(
        // Flat: selection reads from the accent fill and text, not from an edge line (spec §1.3).
        "bg-surface-secondary data-[hovered=true]:not-data-[selected=true]:bg-surface-tertiary",
        "data-[selected=true]:bg-accent/10 data-[selected=true]:text-accent",
      ),
    )
    .with("option", () => "option-surface")
    .with(
      "plain",
      () =>
        "data-[hovered=true]:not-data-[selected=true]:bg-muted/10 data-[selected=true]:bg-accent/10",
    )
    .exhaustive();
  const radiusClassName = match(radius)
    .with("card", () => "rounded-card")
    .with("control", () => "rounded-control")
    .exhaustive();

  return (
    <Radio
      aria-label={ariaLabel}
      className="m-0 w-full items-stretch"
      value={value}
    >
      <Radio.Content
        className={cn(
          tileBaseClassName,
          radiusClassName,
          appearanceClassName,
          className,
        )}
        style={style}
      >
        {children}
      </Radio.Content>
    </Radio>
  );
}
