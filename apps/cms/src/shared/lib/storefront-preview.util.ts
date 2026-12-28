import { cmsEnv } from "./env.constants";

/**
 * The admin preview link of a storefront document: `${pathPrefix}/${slug}` on the public storefront
 * (`SITE_URL`). A document without a slug has no link.
 */
export function storefrontPreview(pathPrefix: string) {
  return ({ slug, }: { slug?: unknown }): null | string =>
    typeof slug === "string" && slug !== "" ? new URL(`${pathPrefix}/${slug}`, cmsEnv.siteUrl).toString() : null;
}
