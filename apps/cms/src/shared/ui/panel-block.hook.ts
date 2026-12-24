import { type RefObject, useEffect, useRef, useState } from "react";

/**
 * Opens and closes a block that stands in the place of its button, such as the question before a cancel. `opener`
 * goes to that button. An old refusal goes when the block opens or closes, through the `dismiss` of the panel.
 *
 * The keyboard loses its place when the block is gone, so the focus goes back to the button. After a saved deed that
 * button may be gone, too; then the title of the card takes the focus. The hook has to live outside the block.
 */
export function usePanelBlock(dismiss: () => void): {
  close: () => void;
  isOpen: boolean;
  open: () => void;
  opener: RefObject<HTMLButtonElement | null>;
} {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const card = useRef<Element | null>(null);

  useEffect(() => {
    // Before the first opening there is no card. A person who already went on to another field stays there.
    if (isOpen || !card.current || document.activeElement !== document.body) return;
    const target = opener.current ?? card.current.querySelector<HTMLElement>(".panel-card__title");

    target?.focus();
  }, [isOpen]);

  return {
    close: () => {
      dismiss();
      setIsOpen(false);
    },
    isOpen,
    open: () => {
      card.current = opener.current?.closest(".panel-card") ?? null;
      dismiss();
      setIsOpen(true);
    },
    opener,
  };
}
