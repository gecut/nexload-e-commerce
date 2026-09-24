import manifest from "./assets-manifest.json";

type Variant = { url: string; width: number };
const assets = manifest as Record<string, Variant[]>;
const byUrl = new Map<string, Variant[]>();
for (const variants of Object.values(assets)) {
  for (const variant of variants) byUrl.set(variant.url, variants);
}

export function assetUrl(logicalPath: string): string {
  const variants = assets[logicalPath];
  if (!variants?.length) throw new Error(`Unknown static asset: ${logicalPath}`);
  return variants.at(-1)!.url;
}

export function assetVariants(url: string): Variant[] | undefined {
  return byUrl.get(url);
}
