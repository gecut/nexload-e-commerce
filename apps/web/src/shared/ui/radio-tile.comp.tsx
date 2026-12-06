import type { CSSProperties, ReactNode } from "react";

import { cn, Radio } from "@heroui/react";
import { match } from "ts-pattern";

export type RadioTileProps = {
  /**
   * `outline` (default): a bordered tile whose border and background turn
   * accent when selected. `plain`: no border; hover and selection tint the
   * background (dense lists such as the catalog categories).
   */
  appearance?: "outline" | "plain";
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
  "relative m-0 w-full flex-1 cursor-pointer text-start font-normal transition outline-none",
  // `outline-none` sets the outline style to none; the focus ring sets it back to solid, or its width and colour draw nothing.
  "data-[focus-visible=true]:outline-solid data-[focus-visible=true]:outline-2 data-[focus-visible=true]:outline-offset-2 data-[focus-visible=true]:outline-accent",
  "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
);

/**
 * One selectable tile in a HeroUI `RadioGroup`: a label that wraps the native
 * radio input, so pressing anywhere on the tile selects it. Callers pass the
 * layout; the tile owns the border, selection, hover and focus styles.
 */
export function RadioTile({
  appearance = "outline",
  "aria-label": ariaLabel,
  children,
  className,
  radius = "control",
  style,
  value,
}: RadioTileProps) {
  const appearanceClassName = match(appearance)
    .with("outline", () =>
      cn(
        "border border-border data-[hovered=true]:not-data-[selected=true]:border-accent/30",
        "data-[selected=true]:border-accent data-[selected=true]:bg-accent/10",
      ),
    )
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
