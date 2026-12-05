/** The native radio inputs in server-rendered markup, in document order. */
export function radioInputs(html: string): string[] {
  return html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
}

/** The `value` of every checked radio input in server-rendered markup. */
export function checkedRadioValues(html: string): string[] {
  return radioInputs(html)
    .filter((input) => /\schecked(=""|\s|>|\/)/.test(input))
    .map((input) => /value="([^"]*)"/.exec(input)?.[1] ?? "");
}
