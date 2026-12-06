import manifest from "./assets-manifest.json";

type Variant = { url: string; width: number };
const assets = manifest as Record<string, Variant[]>;
const byUrl = new Map<string, Variant[]>();

for (const variants of Object.values(assets)) {
  for (const variant of variants) byUrl.set(variant.url, variants);
}

export function assetUrl(logicalPath: string): string {
  const variants = assets[logicalPath];

  const largest = variants?.at(-1);

  if (!largest) throw new Error(`Unknown static asset: ${logicalPath}`);

  return largest.url;
}

export function assetVariants(url: string): Variant[] | undefined {
  return byUrl.get(url);
}
