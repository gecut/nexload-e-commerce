import type { PayloadRequest } from "payload";

import { homeSectionProjectionSchema } from "@repo/contracts/cms";
import { repairHomeSections } from "@repo/schema/content/home-sections-rules";

import { toMedia } from "@/modules/catalog";
import { writeCmsEvent } from "@/shared/lib";

/**
 * The home page as the site draws it: the visible sections in their order. A visitor gets the published page, and the
 * default page while none is published; the preview of the panel gets the draft. How much content a section needs is
 * the decision of the storefront.
 * `log` is the CMS logging wrapper; tests pass a recorder.
 */
export async function readHomePage(
  req: PayloadRequest,
  { isPreview }: { isPreview: boolean },
  log: typeof writeCmsEvent = writeCmsEvent,
) {
  const stored = await req.payload.findGlobal({
    slug: "home-page",
    depth: 1,
    draft: isPreview,
    // The signed token of the preview stands for the staff member who opened it.
    overrideAccess: isPreview,
    req,
  });
  // The access rule also lets staff and services read a page that is not published.
  const isShown = isPreview || stored._status === "published";
  const { repaired, sections } = repairHomeSections(isShown ? stored.sections : null);

  if (repaired) {
    log(
      "warn",
      { event: "content.home-page.repaired", scope: "sections", source: isPreview ? "draft" : "published" },
      "Home page read with a repaired list of sections",
    );
  }

  return {
    bannerImage: isShown ? toMedia(stored.bannerImage, req.url) : null,
    heroVariant: isShown ? stored.heroVariant : "full" as const,
    sections: sections
      .filter(({ visible }) => visible)
      .map(({ key, variant }) => homeSectionProjectionSchema.parse({ key, variant })),
  };
}
