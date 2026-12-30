"use client";

import type { ComponentProps } from "react";

import Link from "next/link";
import { useState } from "react";

export type IntentLinkProps = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  /**
   * What the browser loads before anybody points at the link. `nothing`: for a link on every page that few visitors
   * follow; its frame comes with the first touch. `frame`: the default of every link; the touch then loads the whole page.
   */
  idle: "frame" | "nothing";
};

/**
 * A link that loads one step more as soon as a pointer, a finger or the focus reaches it, so the click finds it there. Only
 * a page that is stored complete is worth `frame`: any other page would be rendered for a click that may never come.
 */
export function IntentLink({ idle, onFocus, onPointerEnter, onTouchStart, ...props }: IntentLinkProps) {
  const [isWanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  const [atRest, wanted] = idle === "nothing" ? [false, null] : [null, true];

  return (
    <Link
      {...props}
      onFocus={(event) => {
        onFocus?.(event);
        want();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        want();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        want();
      }}
      prefetch={isWanted ? wanted : atRest}
    />
  );
}
