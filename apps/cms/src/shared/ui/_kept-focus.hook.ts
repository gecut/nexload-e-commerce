import { type FocusEvent, type RefObject, useEffect, useRef } from "react";

/**
 * A deed can take away the button or the card that had the focus, and the keyboard would start at the top of the page
 * again. Then the title of the same card takes the focus, or the first card when that one is gone, too. Runs after
 * each new `state`; a person who already went on to another field stays there.
 */
export function useKeptFocus(state: unknown): {
  onFocus: (event: FocusEvent) => void;
  root: RefObject<HTMLDivElement | null>;
} {
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<{ card: Element | null; element: Element } | null>(null);

  useEffect(() => {
    if (!last.current || last.current.element.isConnected || document.activeElement !== document.body) return;
    const card = last.current.card?.isConnected ? last.current.card : root.current?.querySelector(".panel-card");
    const target = card?.querySelector<HTMLElement>(".panel-card__title") ?? (card as HTMLElement | null | undefined);

    target?.focus();
  }, [state]);

  return {
    onFocus: ({ target }) => {
      last.current = { card: target.closest(".panel-card"), element: target };
    },
    root,
  };
}
