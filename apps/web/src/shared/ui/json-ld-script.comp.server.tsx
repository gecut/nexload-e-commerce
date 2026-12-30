import "server-only";

type JsonLdScriptProps<Input> = {
  /** Request data such as `params`. */
  input: Promise<Input>
  load: (input: Input) => Promise<string | null>
};

/**
 * Renders a JSON-LD payload from @nexload-sdk/seo. A failed load fails the page: the pages with JSON-LD are stored, and
 * Next.js then keeps the last good one. It must not be caught and logged here, because a log line reads the clock, and
 * Next.js refuses that in a prerender outside of `"use cache"`.
 */
export async function JsonLdScript<Input>({ input, load }: JsonLdScriptProps<Input>) {
  const jsonLd = await load(await input);

  // `jsonLd` is escaped by @nexload-sdk/seo (`<`, `>`, `&`, U+2028, U+2029), so it cannot close the script element.
  return jsonLd === null
    ? null
    : <script dangerouslySetInnerHTML={{ __html: jsonLd }} type="application/ld+json" />;
}
