import { type RefObject, useEffect, useRef, useState } from "react";

export type PanelBlock = {
  close: () => void;
  isOpen: boolean;
  open: () => void;
  opener: RefObject<HTMLButtonElement | null>;
};

/**
 * Opens and closes a block that stands in the place of its button, such as the question before a cancel. `opener`
 * goes to that button. An old refusal goes when a person opens or closes the block, through the `dismiss` of the panel.
 *
 * `isOffered` says whether the order still takes the deed. When it does not, the block closes by itself and would not
 * open again later; its refusal stays, and `panelNotice` shows it.
 *
 * The keyboard loses its place when the block is gone, so the focus goes back to the button. When that is gone, too,
 * `PanelFrame` finds a place. The hook has to live outside the block.
 */
export function usePanelBlock(dismiss: () => void, isOffered: boolean): PanelBlock {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  if (isOpen && !isOffered) setIsOpen(false);

  useEffect(() => {
    // A person who already went on to another field stays there.
    if (wasOpen.current && !isOpen && document.activeElement === document.body) opener.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  return {
    close: () => {
      dismiss();
      setIsOpen(false);
    },
    isOpen,
    open: () => {
      dismiss();
      setIsOpen(true);
    },
    opener,
  };
}
