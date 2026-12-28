type JsonLdGraph = { "@graph": Array<Record<string, unknown>> };

/** The same escapes as @nexload-sdk/seo: no text of the panel can close the script element. */
function escapeForScript(json: string): string {
  return json.replace(/[<>&\u2028\u2029]/g, (character) => (
    `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`
  ));
}

/**
 * Adds the brand to the Product node of a JSON-LD payload from @nexload-sdk/seo: its product entity has no brand field.
 * Remove this file when the SDK takes one.
 */
export function withProductBrand(jsonLd: string, brand: { title: string } | null): string {
  if (brand === null) return jsonLd;
  const document = JSON.parse(jsonLd) as JsonLdGraph;

  return escapeForScript(JSON.stringify({
    ...document,
    "@graph": document["@graph"].map((node) => (
      node["@type"] === "Product" ? { ...node, brand: { "@type": "Brand", name: brand.title } } : node
    )),
  }));
}
