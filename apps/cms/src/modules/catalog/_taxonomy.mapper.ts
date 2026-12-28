import { relationId } from "@/shared/lib";

import type { Category, Tag } from "../../generated/payload-types";

import { toMedia } from "./media.mapper";

export function toCatalogCategory(category: Category, requestURL?: string) {
  return {
    description: category.description ?? null,
    id: category.id,
    image: toMedia(category.image, requestURL),
    parentId: category.parent == null ? null : relationId(category.parent),
    // An empty text means the automatic one, as null does.
    seoDescription: category.seoDescription || null,
    seoTitle: category.seoTitle || null,
    showOnHome: category.showOnHome ?? false,
    slug: category.slug,
    title: category.title,
  };
}

export function toCatalogTag(tag: Tag) {
  return { group: tag.group, id: tag.id, slug: tag.slug, title: tag.title, };
}
