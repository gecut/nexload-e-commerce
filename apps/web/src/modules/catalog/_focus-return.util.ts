/** The heading of the results, for a control that is not there any more. */
export const resultsHeadingSelector = '[data-focus-key="results"]';

export const isShown = (element: Element) => element.getClientRects().length > 0;

/** Next.js keeps the page before in the document, hidden, so a selector can find a control twice. */
export function findShown(selector: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(isShown);
}

/** A selector that finds the same control in the next page: a choice by its name and value, any other by its focus key. */
export function focusSelector(element: Element | null): string {
  if (!(element instanceof HTMLElement)) return resultsHeadingSelector;
  if (element.dataset.focusKey) return `[data-focus-key="${CSS.escape(element.dataset.focusKey)}"]`;

  return element instanceof HTMLInputElement && element.type === "checkbox"
    ? `input[name="${CSS.escape(element.name)}"][value="${CSS.escape(element.value)}"]`
    : resultsHeadingSelector;
}
