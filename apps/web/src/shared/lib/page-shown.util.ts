/**
 * Runs `listener` when the visitor looks at this page again: after another tab or window, or, with `isRestored`, when the
 * browser takes the page out of its back/forward cache, where it missed everything. Returns the way to stop.
 */
export function onPageShown(listener: (isRestored: boolean) => void): () => void {
  const shown = () => {
    if (document.visibilityState === "visible") listener(false);
  };
  const restored = (event: PageTransitionEvent) => {
    if (event.persisted) listener(true);
  };

  document.addEventListener("visibilitychange", shown);
  window.addEventListener("pageshow", restored);

  return () => {
    document.removeEventListener("visibilitychange", shown);
    window.removeEventListener("pageshow", restored);
  };
}
