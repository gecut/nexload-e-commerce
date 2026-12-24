/** The parts of `document` that tell whether the browser tab is shown. */
type Page = EventTarget & Pick<Document, "visibilityState">;

/** Calls `action` each time the page is shown again. The answer ends that. */
export function onReturn(page: Page, action: () => void): () => void {
  const check = () => {
    if (page.visibilityState === "visible") action();
  };

  page.addEventListener("visibilitychange", check);

  return () => {
    page.removeEventListener("visibilitychange", check);
  };
}
