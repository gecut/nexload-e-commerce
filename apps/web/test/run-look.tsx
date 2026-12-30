import type { ReactNode } from "react";

import { type FeatureShop, runFeature } from "./run-feature";

type FieldProps = { onChange?: (event: { currentTarget: { value: string }; target: { value: string } }) => void };

const textOf = (element: Element) => element.textContent.replace(/\s+/g, " ").trim();

/**
 * Draws a look with its feature in a browser of the test, for what a feature test cannot see: that the look has connected
 * a command, a lock or a question. `calls`, `left`, `router` and `close` are the ones of `runFeature`.
 */
export async function runLook(look: ReactNode, shop: Omit<FeatureShop, "isWhole" | "within"> = {}) {
  const page = await runFeature(() => null, {
    ...shop,
    isWhole: true,
    within: ({ children }) => (
      <>
        {look}
        {children}
      </>
    ),
  });
  const button = (name: string) => {
    const found = [...document.querySelectorAll("button")].find((element) => textOf(element) === name || element.getAttribute("aria-label") === name);

    if (!found) throw new Error(`No button «${name}» in: ${textOf(document.body)}`);

    return found;
  };

  return {
    ...page,
    button,
    /** Everything that can be read now, the open dialogs too. */
    text: () => textOf(document.body),
    press: (name: string) => {
      // Found before `act`: a test that fails inside it would also break the tests after it.
      const found = button(name);

      return page.act(() => found.click());
    },
    /**
     * Types into the first field that matches the selector. React looks once, when it is loaded, whether the browser has
     * input events, and there is no browser yet at that moment; so this calls what the field has for a change.
     */
    type: (selector: string, value: string) => {
      const field = document.querySelector<HTMLInputElement>(selector);
      const props = field && Object.entries(field).find(([key]) => key.startsWith("__reactProps$"))?.[1] as FieldProps | undefined;

      if (!props?.onChange) throw new Error(`No field ${selector} in: ${textOf(document.body)}`);

      return page.act(() => props.onChange?.({ currentTarget: { value }, target: { value } }));
    },
  };
}
