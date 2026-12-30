import type { Revalidator } from "@nexload-sdk/payload-revalidate";

import { currentCmsLogger } from "@/shared/lib";

export type CatalogRevalidator = Pick<Revalidator, "send">;

/**
 * Tells the storefront once what the whole run of a job changed. A job calls it after its commits, so a failed send
 * never fails the job: the pages then stay as they are until their cache time ends.
 */
export async function refreshStorefrontCatalog(revalidate: CatalogRevalidator, tags: string[]): Promise<void> {
  try {
    await revalidate.send({ tags, });
  } catch (error) {
    currentCmsLogger("catalog").warn(
      { err: error, event: "catalog.storefront.refresh_failed", outcome: "failure", },
      "A catalog job could not revalidate the storefront",
    );
  }
}
