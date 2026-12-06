import type { Category, Tag } from "../../generated/payload-types";

import { toMedia } from "./media.mapper";

export function toCatalogCategory(category: Category, requestURL?: string) {
  return {
    description: category.description ?? null,
    id: category.id,
    image: toMedia(category.image, requestURL),
    slug: category.slug,
    title: category.title,
  };
}

export function toCatalogTag(tag: Tag) {
  return { id: tag.id, slug: tag.slug, title: tag.title, };
}
