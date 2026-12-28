import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@heroui/styles";

export type MarqueeProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** Draws one round of the row. A copy is hidden from assistive technology, so its links must leave the tab order. */
  children: (isCopy: boolean) => ReactNode;
  className?: string;
  /**
   * Holds the row while the pointer is on it or presses it. Keyboard focus puts it back at its start:
   * only the first round takes focus, and a held row could have carried that round off the screen.
   */
  pauseOnHover?: boolean;
  repeat?: number;
  reverse?: boolean;
  vertical?: boolean;
};

/** One row of moving content. It stands still inside an ancestor with `data-marquee-paused`, which a stop button sets (WCAG 2.2.2). */
export function Marquee({
  children,
  className,
  pauseOnHover = false,
  repeat = 4,
  reverse = false,
  vertical = false,
  ...props
}: MarqueeProps) {
  return (
    <div
      {...props}
      className={cn(
        "group flex gap-(--gap) overflow-hidden p-2 [--duration:40s] [--gap:1rem]",
        // A row that stands still can hide its end, so it scrolls by hand instead.
        "hide-scrollbar motion-reduce:overflow-x-auto",
        vertical ? "flex-col" : "flex-row",
        className,
      )}
    >
      {Array.from({ length: repeat }).map((_, index) => (
        <div
          key={index}
          aria-hidden={index > 0 || undefined}
          className={cn("flex shrink-0 justify-around gap-(--gap) in-data-marquee-paused:[animation-play-state:paused]", {
            "animate-marquee flex-row": !vertical,
            "animate-marquee-vertical flex-col": vertical,
            "group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused] group-has-focus-visible:animate-none":
              pauseOnHover,
            "[animation-direction:reverse]": reverse,
          })}
        >
          {children(index > 0)}
        </div>
      ))}
    </div>
  );
}
