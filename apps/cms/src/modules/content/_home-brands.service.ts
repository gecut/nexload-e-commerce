import type { PayloadRequest } from "payload";

import { toMedia } from "@/modules/catalog";

/** The brands of the home page: those of `slugs` that have a logo, by title. `slugs` are the brands with a published product. */
export async function readHomeBrands(req: PayloadRequest, slugs: string[]) {
  if (slugs.length === 0) return [];
  const { docs } = await req.payload.find({
    collection: "brands",
    depth: 1,
    overrideAccess: false,
    pagination: false,
    req,
    sort: ["title", "id"],
    where: { logo: { exists: true }, slug: { in: slugs } },
  });

  return docs.flatMap(({ id, logo, slug, title }) => {
    const image = toMedia(logo, req.url);

    return image === null ? [] : [{ id, logo: image, slug, title }];
  });
}
