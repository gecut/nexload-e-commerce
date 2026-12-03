import "server-only";

import { seoLogger } from "@/shared/lib/seo.server";

type JsonLdScriptProps = {
  load: () => Promise<string | null>
};

/** Renders a JSON-LD payload from @nexload-sdk/seo; a failed load drops the script, not the page. */
export async function JsonLdScript({ load }: JsonLdScriptProps) {
  const jsonLd = await load().catch((error: unknown) => {
    seoLogger.warn({ err: error, event: "web.seo.jsonld.failed" }, "JSON-LD load failed");

    return null;
  });

  // `jsonLd` is escaped by @nexload-sdk/seo (`<`, `>`, `&`, U+2028, U+2029), so it cannot close the script element.
  return jsonLd === null
    ? null
    : <script dangerouslySetInnerHTML={{ __html: jsonLd }} type="application/ld+json" />;
}
