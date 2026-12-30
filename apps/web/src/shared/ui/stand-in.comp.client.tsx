"use client";

import type { ComponentProps } from "react";

/**
 * The plain elements that hold the place of a HeroUI part until its code is there (`useLazyPart`). They carry the classes of
 * the real part, so nothing moves when it takes over. Only for that moment: every other control is a HeroUI component.
 */
export function StandInButton(props: Omit<ComponentProps<"button">, "aria-expanded" | "type">) {
  return <button {...props} aria-expanded="false" type="button" />;
}

export function StandInSearchInput(props: Omit<ComponentProps<"input">, "autoComplete" | "type">) {
  return <input {...props} autoComplete="off" type="search" />;
}
