"use client";

import { createContext, type ReactNode, use, useId } from "react";

type PanelBlocked = {
  /** The place of the sentence in the first card; a waiting button points to it. */
  id: string;
  /** Why nothing may be sent now. */
  text: string;
};

const BlockedContext = createContext<PanelBlocked | null>(null);

type PanelBlockedProviderProps = { blocked: string | null; children: ReactNode };

/** Tells every button and box of a panel why it waits, however deep it stands. */
export function PanelBlockedProvider({ blocked, children }: PanelBlockedProviderProps) {
  const id = useId();

  return <BlockedContext value={blocked === null ? null : { id, text: blocked }}>{children}</BlockedContext>;
}

/** Why the buttons of this panel wait, or null when they work. */
export const usePanelBlocked = () => use(BlockedContext);
